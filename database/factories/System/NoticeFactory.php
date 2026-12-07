<?php

namespace Database\Factories\System;

use App\Models\System\Notice;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Notice>
 */
class NoticeFactory extends Factory
{
    protected $model = Notice::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->sentence(5),
            'type' => fake()->randomElement([Notice::TYPE_NOTICE, Notice::TYPE_ANNOUNCEMENT]),
            'content' => fake()->paragraphs(2, true),
            'status' => Notice::STATUS_NORMAL,
            'creator_id' => null,
            'remark' => null,
        ];
    }

    public function closed(): static
    {
        return $this->state(fn (): array => [
            'status' => Notice::STATUS_CLOSED,
        ]);
    }
}
