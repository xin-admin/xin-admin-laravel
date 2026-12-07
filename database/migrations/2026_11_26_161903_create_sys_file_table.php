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
        Schema::create('sys_file_group', function (Blueprint $table) {
            $table->id();
            $table->integer('parent_id')->default(0)->comment('父级分组ID');
            $table->string('name', 50)->comment('分组名称');
            $table->integer('sort')->default(0)->comment('排序');
            $table->string('describe', 500)->nullable()->comment('分组描述');
            $table->timestamps();
            $table->comment('系统文件分组表');
        });

        Schema::create('sys_file', function (Blueprint $table) {
            $table->id();
            $table->integer('group_id')->default(0)->index()->comment('所属分组ID');
            $table->integer('channel')->default(10)->comment('上传来源（10系统用户 20应用用户）');
            $table->string('disk', 20)->comment('存储磁盘');
            $table->integer('file_type')->comment('文件类型');
            $table->string('file_name', 255)->comment('原始文件名');
            $table->string('file_path', 255)->comment('存储路径');
            $table->unsignedBigInteger('file_size')->comment('文件大小（字节）');
            $table->string('file_ext', 20)->comment('文件扩展名');
            $table->unsignedBigInteger('uploader_id')->nullable()->index()->comment('上传者ID');
            $table->softDeletes();
            $table->timestamps();
            $table->comment('系统文件表');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sys_file');
        Schema::dropIfExists('sys_file_group');
    }
};
