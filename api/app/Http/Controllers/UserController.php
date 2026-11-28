<?php

namespace App\Http\Controllers;

use App\Http\Requests\UpdateUserRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $page = $request->input('page', 1);
        $perPage = $request->input('per_page', 1000);
        $query = User::query();
        if ($request->has('search')) {
            $searchResults = User::search($request->input('search'))->get();
            $query = $query->whereIn('id', $searchResults->pluck('id'));
        }
        $users = $query->with('roles')->paginate($perPage, ['*'], 'page', $page);

        return response()->json($users);
    }

    public function store(Request $request)
    {
        $user = new User;
        $user->nickname = $request->input('nickname');
        $user->firstname = $request->input('firstname');
        $user->lastname = $request->input('lastname');
        $user->email = $request->input('email');
        $user->save();

        return response()->json($user);
    }

    public function show($id)
    {
        $user = User::with('roles')->with('groups')->findOrFail($id);
        if ($user->hasRole('admin')) {
            $user->role = 1;
        } elseif ($user->hasRole('unitleader')) {
            $user->role = 2;
        }

        return response()->json($user);
    }

    public function getUserInfo(Request $request)
    {
        $user = Auth::user();

        if (! $user) {
            return response()->json([
                'status' => false,
            ], 404);
        }
        $user->load('roles');
        $user->load('groups');

        return response()->json($user, 200);
    }

    public function update(UpdateUserRequest $request, $id)
    {
        $user = User::findOrFail($id);
        $validated = $request->validated();
        $isSelf = $user->is(Auth::user());

        DB::transaction(function () use ($user, $validated, $isSelf) {
            $user->update(Arr::except($validated, ['role', 'groups']));

            // Die eigene Rolle darf nicht geändert werden (kein Aussperren, keine Selbst-Eskalation).
            if (! $isSelf) {
                $role = $validated['role'] ?? null;
                if ($role == 1) {
                    $user->syncRoles(['admin']);
                } elseif ($role == 2) {
                    $user->syncRoles(['unitleader']);
                } else {
                    $user->syncRoles([]);
                }
            }

            if (array_key_exists('groups', $validated)) {
                $user->groups()->sync($validated['groups']);
            }
        });

        return response()->json($user->fresh(['roles', 'groups']));
    }

    public function destroy($id)
    {
        $user = User::findOrFail($id);
        if ($user->is(Auth::user())) {
            return response()->json(['message' => 'Der eigene Account kann nicht gelöscht werden.'], 403);
        }
        $user->delete();

        return response()->json('User removed successfully');
    }
}
