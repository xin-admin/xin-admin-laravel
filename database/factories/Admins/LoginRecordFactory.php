<?php

namespace Database\Factories\Admins;

use App\Models\Admins\LoginRecord;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<LoginRecord>
 */
class LoginRecordFactory extends Factory
{
    /**
     * The name of the factory's corresponding model.
     *
     * @var class-string<LoginRecord>
     */
    protected $model = LoginRecord::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'username' => 'admin',
            'user_id' => 1,
            'ipaddr' => fake()->ipv4(),
            'login_location' => '本地',
            'browser' => 'Chrome',
            'os' => 'Windows',
            'status' => LoginRecord::STATUS_SUCCESS,
            'msg' => '登录成功',
            'login_time' => now(),
        ];
    }

    public function failed(string $message = '账号或密码错误'): static
    {
        return $this->state(fn (): array => [
            'status' => LoginRecord::STATUS_FAILED,
            'msg' => $message,
        ]);
    }
}
