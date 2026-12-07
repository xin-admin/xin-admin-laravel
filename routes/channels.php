<?php

use App\Models\Admins\Admin;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (string) $user->id === (string) $id;
});

Broadcast::channel('admin.notices', function (?Admin $admin): bool {
    return $admin instanceof Admin && $admin->status === 1;
}, ['guards' => ['admin']]);
