<?php

namespace App\Http\Controllers;

use App\Models\File;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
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
        $maxBytes = self::maxUploadBytes();

        return [
            'file',
            ...($maxBytes ? ['max:'.intdiv($maxBytes, 1024)] : []),
            'mimes:'.self::ALLOWED_EXTENSIONS,
            'extensions:'.self::ALLOWED_EXTENSIONS,
        ];
    }

    private static function normalizeExtension(string $extension): string
    {
        $extension = strtolower($extension);

        return $extension === 'jpeg' ? 'jpg' : $extension;
    }

    private static function deletePublicFile(?string $url): void
    {
        if (! $url) {
            return;
        }
        $relative = ltrim(Str::after($url, '/storage/'), '/');
        if ($relative === '' || Str::startsWith($relative, 'default_thumbnails/')) {
            return;
        }
        Storage::disk('public')->delete($relative);
    }

    public static function maxUploadBytes(): ?int
    {
        $limits = [];
        foreach (['upload_max_filesize', 'post_max_size'] as $setting) {
            $bytes = ini_parse_quantity((string) ini_get($setting));
            if ($bytes > 0) {
                $limits[] = $bytes;
            }
        }

        return $limits ? min($limits) : null;
    }

    public function limits()
    {
        return response()->json([
            'max_size' => self::maxUploadBytes(),
            'allowed_extensions' => explode(',', self::ALLOWED_EXTENSIONS),
        ]);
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
            'category' => 'nullable|string|max:255',
        ]);

        $user = Auth::user();
        $groupId = null;
        if (! $user->hasRole('admin')) {
            $groupId = $user->groups->first()?->id;
            if (! $groupId) {
                return response()->json(['message' => 'Du bist keiner Gruppe zugewiesen und kannst deshalb keine Dateien hochladen.'], 403);
            }
        }

        $fileData = $request->file('file');
        // Die Endung ist durch die Validierung auf die Allowlist beschränkt.
        $extension = strtolower($fileData->getClientOriginalExtension());
        $filename = time().'_'.Str::random(12).'.'.$extension;
        $name = pathinfo($fileData->getClientOriginalName(), PATHINFO_FILENAME);

        $newFile = new File;
        $newFile->path = Storage::url('public/uploads/'.$filename);
        $newFile->extension = $extension;
        $newFile->category = $validatedData['category'] ?? 'general';
        $newFile->name = $name !== '' ? Str::limit($name, 255, '') : $filename;
        $newFile->group_id = $groupId;

        if (! $this->storeFileAndCreateThumbnail($fileData, $filename, $newFile)) {
            return response()->json(['message' => 'Die Datei konnte nicht gespeichert werden.'], 500);
        }

        try {
            $newFile->save();
        } catch (\Throwable $e) {
            self::deletePublicFile($newFile->path);
            if ($newFile->thumbnail !== $newFile->path) {
                self::deletePublicFile($newFile->thumbnail);
            }
            throw $e;
        }

        return response()->json($newFile->fresh(), 201);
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
        $user = Auth::user()->load('groups');
        $userGroupIds = $user->groups->pluck('id');
        $userHasGroupId = $userGroupIds->contains($file->group_id);
        if (! $user->hasRole('admin') && ! $userHasGroupId) {
            if ($file->user_id !== $user->id) {
                return response()->json(['message' => 'You are not allowed to update this file'], 403);
            }
        }
        if ($fileData && self::normalizeExtension($fileData->getClientOriginalExtension()) !== self::normalizeExtension($file->extension)) {
            return response()->json(['message' => 'Die Ersatzdatei muss denselben Dateityp haben ('.$file->extension.').'], 422);
        }
        $file->fill(Arr::except($validatedData, ['file']));
        if ($fileData) {
            if ($file->thumbnail !== $file->path) {
                self::deletePublicFile($file->thumbnail);
            }
            $file->thumbnail = null;
            $filename = basename($file->path);
            if (! $this->storeFileAndCreateThumbnail($fileData, $filename, $file)) {
                return response()->json(['message' => 'Die Datei konnte nicht gespeichert werden.'], 500);
            }
        }
        $file->save();

        return response()->json($file->fresh());
    }

    public function destroy($id)
    {
        $file = File::findOrFail($id);
        $user = Auth::user();
        if (! $user->hasRole('admin')) {
            $groups = $user->groups->pluck('id');
            $groupId = $file->group_id;
            if (! $groups->contains($groupId)) {
                return response()->json(['message' => 'Unauthorized'], 403);
            }
        }

        self::deletePublicFile($file->path);
        if ($file->thumbnail !== $file->path) {
            self::deletePublicFile($file->thumbnail);
        }

        $file->delete();

        return response()->json(['message' => 'File deleted successfully']);
    }

    private function storeFileAndCreateThumbnail($fileData, $filename, $newFile): bool
    {
        if (! Storage::disk('public')->putFileAs('uploads', $fileData, $filename)) {
            Log::error('File upload: could not write file to storage', ['filename' => $filename]);

            return false;
        }

        $extension = strtolower($newFile->extension);

        try {
            if (in_array($extension, ['jpg', 'jpeg', 'png', 'gif'])) {
                $thumbnailPath = 'thumbnails/'.$filename;
                Image::configure(['driver' => extension_loaded('imagick') ? 'imagick' : 'gd']);
                $thumbnail = Image::make($fileData->getRealPath())->resize(200, null, function ($constraint) {
                    $constraint->aspectRatio();
                    $constraint->upsize();
                });

                Storage::disk('public')->put($thumbnailPath, $thumbnail->stream()->__toString());
                $thumbnail->destroy();
                $newFile->thumbnail = Storage::url($thumbnailPath);
            } elseif ($extension === 'pdf') {
                $thumbnailPath = 'thumbnails/'.$filename.'.png';

                $imagick = new Imagick;
                $imagick->setResolution(72, 72);
                $imagick->readImage($fileData->getRealPath().'[0]');
                if ($imagick->getImageWidth() > $imagick->getImageHeight()) {
                    $imagick->rotateImage(new ImagickPixel('none'), -90);
                }
                $imagick->setImageFormat('png');

                $imagick->setImageCompressionQuality(90);
                Storage::disk('public')->put($thumbnailPath, $imagick->getImageBlob());
                $newFile->thumbnail = Storage::url($thumbnailPath);

                $imagick->clear();
                $imagick->destroy();
            } elseif ($extension === 'svg' || $extension === 'ico') {
                $newFile->thumbnail = $newFile->path;
            } elseif (in_array($extension, ['docx', 'xlsx', 'pptx', 'mp3', 'mp4', 'zip'])) {
                $newFile->thumbnail = Storage::url('default_thumbnails/'.$extension.'.svg');
            }
        } catch (\Throwable $e) {
            Log::warning('File upload: thumbnail could not be created', [
                'filename' => $filename,
                'error' => $e->getMessage(),
            ]);
            $newFile->thumbnail = null;
        }

        return true;
    }
}
