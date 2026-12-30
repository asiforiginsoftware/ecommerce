<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class CreateAdminCommand extends Command
{
    protected $signature = 'admin:create
        {--name= : Admin full name}
        {--email= : Admin email address}
        {--password= : Admin password (leave blank to prompt securely)}';

    protected $description = 'Create or update a Mumbai Made admin account';

    public function handle(): int
    {
        $name = trim((string) ($this->option('name') ?: $this->ask('Admin name', 'Mumbai Made Admin')));
        $email = strtolower(trim((string) ($this->option('email') ?: $this->ask('Admin email'))));
        $password = (string) ($this->option('password') ?: $this->secret('Admin password (min 8 characters)'));

        if ($name === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->error('Please provide a valid name and email address.');
            return self::FAILURE;
        }

        if (strlen($password) < 8) {
            $this->error('Password must be at least 8 characters long.');
            return self::FAILURE;
        }

        $user = User::firstOrNew(['email' => $email]);
        $user->name = $name;
        $user->password = $password;
        $user->role = 'admin';
        $user->is_admin = true;
        $user->is_active = true;
        $user->email_verified_at = $user->email_verified_at ?? now();
        $user->save();

        $this->info("Admin account saved: {$user->email}");

        return self::SUCCESS;
    }
}
