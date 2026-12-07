<?php

use App\Models\Admins\Admin;
use App\Models\System\SysFile;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('super admin can manage file groups and full file lifecycle including trash and download', function () {
    Storage::fake();

    $superAdmin = Admin::factory()->create(['id' => 1]);

    $groupA = $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.file.group.store'), [
            'parent_id' => 0,
            'name' => '素材库',
            'sort' => 1,
        ])
        ->assertCreated()
        ->json('data.id');

    $groupB = $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.file.group.store'), [
            'parent_id' => 0,
            'name' => '归档库',
            'sort' => 2,
        ])
        ->assertCreated()
        ->json('data.id');

    $uploadResponse = $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.file.list.upload'), [
            'file' => UploadedFile::fake()->create('report.pdf', 128, 'application/pdf'),
            'group_id' => $groupA,
        ])
        ->assertCreated();

    $fileId = (int) $uploadResponse->json('data.id');
    $filePath = (string) $uploadResponse->json('data.file_path');

    Storage::assertExists($filePath);
    expect($uploadResponse->json('data.file_url'))->not->toBeEmpty();
    expect($uploadResponse->json('data.preview_url'))->not->toBeEmpty();

    // Cannot delete group while files exist
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.file.group.destroy', $groupA))
        ->assertStatus(422);

    // Rename & search
    $this->actingAs($superAdmin, 'admin')
        ->putJson(route('admin.system.file.list.rename', $fileId), ['name' => 'annual-report.pdf'])
        ->assertOk()
        ->assertJsonPath('data.file_name', 'annual-report.pdf');

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.file.list.index', ['name' => 'annual']))
        ->assertOk()
        ->assertJsonPath('total', 1);

    // Copy to group B
    $copyResponse = $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.file.list.copy'), [
            'ids' => $fileId,
            'group_id' => $groupB,
        ])
        ->assertOk();

    $copiedId = (int) $copyResponse->json('data.id');
    $copiedPath = (string) $copyResponse->json('data.file_path');

    Storage::assertExists($copiedPath);

    // Move original to group B so group A can be deleted
    $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.file.list.move'), [
            'ids' => [$fileId],
            'group_id' => $groupB,
        ])
        ->assertOk();

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.file.group.destroy', $groupA))
        ->assertOk();

    // Public download works
    $this->get(route('admin.system.file.download', $fileId))
        ->assertOk();

    // Soft delete -> trashed -> restore -> soft delete -> clean trashed
    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.file.list.destroy', $fileId))
        ->assertOk();

    $this->actingAs($superAdmin, 'admin')
        ->getJson(route('admin.system.file.list.trashed'))
        ->assertOk()
        ->assertJsonPath('total', 1);

    $this->actingAs($superAdmin, 'admin')
        ->postJson(route('admin.system.file.list.restore', $fileId))
        ->assertOk();

    expect(SysFile::query()->find($fileId))->not->toBeNull();

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.file.list.batch-destroy'), ['ids' => [$fileId, $copiedId]])
        ->assertOk();

    $this->actingAs($superAdmin, 'admin')
        ->deleteJson(route('admin.system.file.list.clean-trashed'))
        ->assertOk()
        ->assertJsonPath('data.count', 2);

    Storage::assertMissing($filePath);
    Storage::assertMissing($copiedPath);
});
