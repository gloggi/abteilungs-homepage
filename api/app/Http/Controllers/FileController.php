<?php

namespace App\Http\Controllers;

use App\Models\File;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Imagick;
use ImagickPixel;
use Intervention\Image\ImageManagerStatic as Image;

class FileController extends Controller
{
    private const ALLOWED_EXTENSIONS = 'jpeg,png,jpg,gif,svg,pdf,ico,docx,xlsx,pptx,mp3,mp4,zip';

    private function fileRules(): array
    {
        // `mimes` prüft den aus dem Inhalt erkannten Typ, `extensions` die Dateiendung.
        // Beide zusammen verhindern, dass z. B. ein JPEG-Polyglot als .html/.php abgelegt wird.
        return [
            'file',
            'max:50000',
            'mimes:'.self::ALLOWED_EXTENSIONS,
            'extensions:'.self::ALLOWED_EXTENSIONS,
        ];
    }

    private static function normalizeExtension(string $extension): string
    {
        $extension = strtolower($extension);

        return $extension === 'jpeg' ? 'jpg' : $extension;
    }

    public function index(Request $request)
    {
        $perPage = $request->input('per_page', 1000);
        $extensions = $request->input('extensions');
        $user = Auth::user();
        $query = File::orderBy('id', 'desc');
        if (! $user->hasRole('admin')) {
            $groupIds = $user->groups->pluck('id');
            $query->whereIn('group_id', $groupIds);
        }

        if ($extensions) {
            $extensionsArray = explode(',', $extensions);
            $query->whereIn('extension', $extensionsArray);
        }

        if ($request->has('search')) {
            $search = $request->input('search');
            $query->where('name', 'like', "%{$search}%");
        }

        $files = $query->paginate($perPage);

        return response()->json($files);
    }

    public function store(Request $request)
    {
        $validatedData = $request->validate([
            'file' => ['required', ...$this->fileRules()],
            'category' => 'string|max:255',
        ]);

        $fileData = $request->file('file');
        // Die Endung ist durch die Validierung auf die Allowlist beschränkt.
        $extension = strtolower($fileData->getClientOriginalExtension());

        $filename = time().'_'.rand().'.'.$extension;
        $category = $validatedData['category'];
        $filePath = 'public/uploads/'.$filename;
        $name = implode('.', array_slice(explode('.', $fileData->getClientOriginalName()), 0, -1));
        $filePath = Storage::url($filePath);
        $user = Auth::user();
        $newFile = new File;
        $newFile->path = $filePath;
        $newFile->extension = $extension;
        $newFile->category = $category;
        $newFile->name = $name;
        if (! $user->hasRole('admin')) {
            $newFile->group_id = $user->groups->first()->id;
        }

        $this->storeFileAndCreateThumbnail($fileData, $filename, $newFile);

        $newFile->save();

        return response()->json(['message' => 'File uploaded successfully']);
    }

    public function show($id)
    {
        $user = Auth::user();
        $file = File::findOrFail($id);
        if (! $user->hasRole('admin')) {
            $groups = $user->groups->pluck('id');
            $groupId = $file->group_id;
            if (! $groups->contains($groupId)) {
                return response()->json(['message' => 'You are not allowed to view this file'], 403);
            }
        }

        return response()->json($file);
    }

    public function update(Request $request, $id)
    {
        $validatedData = $request->validate([
            'name' => 'string|max:255',
            'category' => 'string|max:255',
            'file' => ['sometimes', ...$this->fileRules()],
        ]);
        $fileData = $request->file('file');
        $file = File::findOrFail($id);
        // Die Ersatzdatei wird unter dem bisherigen Dateinamen gespeichert, sie muss also denselben Typ haben.
        if ($fileData && self::normalizeExtension($fileData->getClientOriginalExtension()) !== self::normalizeExtension($file->extension)) {
            return response()->json(['message' => 'Die Ersatzdatei muss denselben Dateityp haben ('.$file->extension.').'], 422);
        }
        $user = Auth::user()->load('groups');
        $userGroupIds = $user->groups->pluck('id');
        $userHasGroupId = $userGroupIds->contains($file->group_id);
        if (! $user->hasRole('admin') && ! $userHasGroupId) {
            if ($file->user_id !== $user->id) {
                return response()->json(['message' => 'You are not allowed to update this file'], 403);
            }
        }
        $file->update(Arr::except($validatedData, ['file']));
        if ($fileData) {
            Storage::disk('public')->delete(str_replace('/storage/', '', $file->path));
            if ($file->thumbnail) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $file->thumbnail));
            }
            $splitted = explode('/', $file->path);
            $filename = end($splitted);
            $this->storeFileAndCreateThumbnail($fileData, $filename, $file);
            $file->save();
        }

        return response()->json(['message' => 'File updated successfully']);
    }

    public function destroy($id)
    {
        $file = File::findOrFail($id);
        $user = Auth::user();
        $user = Auth::user();
        if (! $user->hasRole('admin')) {
            $groups = $user->groups->pluck('id');
            $groupId = $file->group_id;
            if (! $groups->contains($groupId)) {
                return response()->json(['message' => 'Unauthorized'], 403);
            }
        }

        Storage::disk('public')->delete(str_replace('/storage/', '', $file->path));

        if ($file->thumbnail) {
            Storage::disk('public')->delete(str_replace('/storage/', '', $file->thumbnail));
        }

        $file->delete();

        return response()->json(['message' => 'File deleted successfully']);
    }

    private function storeFileAndCreateThumbnail($fileData, $filename, $newFile)
    {
        Storage::disk('public')->putFileAs('uploads', $fileData, $filename);
        if (in_array(strtolower($newFile->extension), ['jpg', 'jpeg', 'png', 'gif'])) {
            $thumbnailPath = 'thumbnails/'.$filename;
            $thumbnail = Image::make($fileData)->resize(200, null, function ($constraint) {
                $constraint->aspectRatio();
            });

            $thumbnailStream = $thumbnail->stream()->__toString();
            Storage::disk('public')->put($thumbnailPath, $thumbnailStream);
            $newFile->thumbnail = Storage::url($thumbnailPath);
        } elseif ($newFile->extension === 'pdf') {
            $thumbnailPath = 'thumbnails/'.$filename.'.png';

            $imagick = new Imagick;
            $imagick->setResolution(72, 72);
            $imagick->readImage($fileData.'[0]');
            if ($imagick->getImageWidth() > $imagick->getImageHeight()) {
                $imagick->rotateImage(new ImagickPixel('none'), -90);
            }
            $imagick->setImageFormat('png');

            $imagick->setImageCompressionQuality(90);
            $imageString = $imagick->getImageBlob();
            Storage::disk('public')->put($thumbnailPath, $imageString);
            $newFile->thumbnail = Storage::url($thumbnailPath);

            $imagick->clear();
            $imagick->destroy();
        } elseif ($newFile->extension === 'svg') {
            $newFile->thumbnail = $newFile->path;
        } elseif (in_array($newFile->extension, ['docx', 'xlsx', 'pptx', 'mp3', 'mp4', 'zip'])) {
            $newFile->thumbnail = Storage::url('default_thumbnails/'.$newFile->extension.'.svg');
        }
    }
}
