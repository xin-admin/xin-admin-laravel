<?php

namespace Database\Factories\Admins;

use App\Models\Admins\OperationLog;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<OperationLog>
 */
class OperationLogFactory extends Factory
{
    /**
     * The name of the factory's corresponding model.
     *
     * @var class-string<OperationLog>
     */
    protected $model = OperationLog::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'admin_id' => 1,
            'username' => 'admin',
            'nickname' => '管理员',
            'module' => '管理员管理',
            'action' => '新增管理员',
            'method' => 'POST',
            'route_name' => 'admin.system.user.store',
            'path' => '/admin/system/user',
            'ip' => fake()->ipv4(),
            'location' => '本地',
            'browser' => 'Chrome',
            'os' => 'Windows',
            'user_agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0',
            'request_params' => ['username' => 'tester'],
            'response_code' => 201,
            'status' => OperationLog::STATUS_SUCCESS,
            'error_message' => null,
            'duration_ms' => fake()->numberBetween(5, 120),
            'operated_at' => now(),
        ];
    }

    public function failed(int $code = 422, string $message = '参数校验失败'): static
    {
        return $this->state(fn (): array => [
            'response_code' => $code,
            'status' => OperationLog::STATUS_FAILED,
            'error_message' => $message,
        ]);
    }
}
