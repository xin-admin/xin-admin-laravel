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
        Schema::create('sys_site_config_group', function (Blueprint $table) {
            $table->id();
            $table->string('title', 50)->comment('分组标题');
            $table->string('key', 50)->unique()->comment('分组标识');
            $table->string('remark', 255)->nullable()->comment('备注');
            $table->timestamps();
            $table->comment('站点配置分组表');
        });

        Schema::create('sys_site_config_items', function (Blueprint $table) {
            $table->id();
            $table->string('key', 50)->comment('配置键');
            $table->string('title', 50)->comment('配置标题');
            $table->string('describe', 500)->nullable()->default('')->comment('配置描述');
            $table->text('values')->nullable()->comment('配置值');
            $table->string('type', 50)->comment('控件类型');
            $table->string('options', 500)->nullable()->comment('选项配置');
            $table->string('props', 500)->nullable()->comment('组件属性');
            $table->unsignedBigInteger('group_id')->index()->comment('所属分组ID');
            $table->integer('sort')->default(0)->comment('排序');
            $table->timestamps();
            $table->unique(['key', 'group_id'], 'sys_site_config_items_key_group_unique');
            $table->comment('站点配置项表');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sys_site_config_items');
        Schema::dropIfExists('sys_site_config_group');
    }
};
