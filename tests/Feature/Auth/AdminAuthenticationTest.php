<?php

use App\Models\Admins\Admin;
use App\Models\User;
use Illuminate\Support\Facades\RateLimiter;

test('admin login screen can be rendered', function () {
    $response = $this->get(route('admin.login'));

    $response->assertOk();
});

test('admins can authenticate using the login screen', function () {
    $admin = Admin::factory()->create();

    $response = $this->post(route('admin.login.store'), [
        'email' => $admin->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticated('admin');
    $this->assertGuest('web');
    $response->assertRedirect(route('admin.dashboard', absolute: false));
});

test('admins can not authenticate with invalid password', function () {
    $admin = Admin::factory()->create();

    $response = $this->post(route('admin.login.store'), [
        'email' => $admin->email,
        'password' => 'wrong-password',
    ]);

    $this->assertGuest('admin');
    $response->assertSessionHasErrors('email');
});

test('admins can not authenticate with missing credentials', function () {
    $response = $this->post(route('admin.login.store'), []);

    $this->assertGuest('admin');
    $response->assertSessionHasErrors(['email', 'password']);
});

test('users can not authenticate as admins', function () {
    $user = User::factory()->create();

    $this->post(route('admin.login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertGuest('admin');
});

test('guests are redirected to the admin login screen', function () {
    $response = $this->get(route('admin.dashboard'));

    $response->assertRedirect(route('admin.login'));
});

test('authenticated admins are redirected from the login screen', function () {
    $admin = Admin::factory()->create();

    $response = $this->actingAs($admin, 'admin')->get(route('admin.login'));

    $response->assertRedirect(route('admin.dashboard'));
});

test('authenticated users can still view the admin login screen', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->get(route('admin.login'));

    $response->assertOk();
});

test('admins can logout', function () {
    $admin = Admin::factory()->create();

    $response = $this->actingAs($admin, 'admin')->post(route('admin.logout'));

    $this->assertGuest('admin');
    $response->assertRedirect(route('admin.login'));
});

test('admin logout does not destroy the user session', function () {
    $user = User::factory()->create();
    $admin = Admin::factory()->create();

    $this->actingAs($user)->actingAs($admin, 'admin')->post(route('admin.logout'));

    $this->assertGuest('admin');
    $this->assertAuthenticated('web');
});

test('admins are rate limited', function () {
    $admin = Admin::factory()->create();

    RateLimiter::increment(md5('admin-login'.implode('|', [$admin->email, '127.0.0.1'])), amount: 5);

    $response = $this->post(route('admin.login.store'), [
        'email' => $admin->email,
        'password' => 'wrong-password',
    ]);

    $response->assertTooManyRequests();
});
