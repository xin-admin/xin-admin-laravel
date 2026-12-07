<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::dropIfExists('admins_role_rule');
        Schema::dropIfExists('admins_rule');

        Schema::create('admins_role_permission', function (Blueprint $table) {
            $table->unsignedBigInteger('role_id')->comment('角色ID');
            $table->string('permission', 100)->comment('权限标识');
            $table->primary(['role_id', 'permission'], 'admins_role_permission_primary');
            $table->comment('角色权限关联表');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('admins_role_permission');

        Schema::create('admins_rule', function (Blueprint $table) {
            $table->id();
            $table->integer('parent_id')->default(0);
            $table->string('type', 20);
            $table->string('key', 100)->unique();
            $table->string('name', 100);
            $table->string('path', 100)->nullable();
            $table->string('icon', 100)->nullable();
            $table->integer('order')->default(0);
            $table->string('local', 100)->nullable();
            $table->integer('status')->default(1);
            $table->integer('hidden')->default(1);
            $table->integer('link')->default(0);
            $table->timestamps();
        });

        Schema::create('admins_role_rule', function (Blueprint $table) {
            $table->integer('role_id');
            $table->integer('rule_id');
            $table->primary(['role_id', 'rule_id'], 'role_rule_primary');
        });
    }
};
