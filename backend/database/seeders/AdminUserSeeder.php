<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = strtolower(trim((string) config('admin.email')));
        $password = (string) config('admin.password');
        $name = trim((string) config('admin.name', 'Mumbai Made Admin'));

        if ($email === '' || $password === '') {
            $this->command?->warn('Skipping AdminUserSeeder: set ADMIN_EMAIL and ADMIN_PASSWORD in .env or run php artisan admin:create.');
            return;
        }

        $user = User::firstOrNew(['email' => $email]);
        $user->name = $name !== '' ? $name : 'Mumbai Made Admin';
        $user->password = $password;
        $user->role = 'admin';
        $user->is_admin = true;
        $user->is_active = true;
        $user->email_verified_at = $user->email_verified_at ?? now();
        $user->save();
    }
}
?>