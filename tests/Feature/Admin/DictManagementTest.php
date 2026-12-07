<?php

use App\Models\Admins\Admin;

test('super admin can manage dictionaries and items and public all endpoint returns active records', function () {
    $superAdmin = Admin::factory()->create(['id' => 1]);

    $dictResponse = $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.dict.list.store'), [
            'name' => '订单状态',
            'code' => 'order_status',
            'describe' => '订单流转状态',
            'status' => 0,
            'sort' => 1,
        ])
        ->assertCreated();

    $dictId = (int) $dictResponse->json('data.id');

    $itemResponse = $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.dict.item.store'), [
            'dict_id' => $dictId,
            'label' => '已支付',
            'value' => 'paid',
            'color' => 'green',
            'status' => 0,
            'sort' => 1,
        ])
        ->assertCreated();

    $itemId = (int) $itemResponse->json('data.id');

    // Duplicate value in same dict fails validation
    $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.dict.item.store'), [
            'dict_id' => $dictId,
            'label' => '重复支付',
            'value' => 'paid',
            'status' => 0,
        ])
        ->assertUnprocessable();

    // Public endpoint returns active dicts with active items
    $this->getJson(route('admin.system.dict.all'))
        ->assertOk()
        ->assertJsonPath('data.0.code', 'order_status')
        ->assertJsonPath('data.0.dict_items.0.value', 'paid');

    // Cannot delete dict while items exist
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.dict.list.destroy', $dictId))
        ->assertStatus(422);

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.dict.item.destroy', $itemId))
        ->assertOk();

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.dict.list.destroy', $dictId))
        ->assertOk();
});
