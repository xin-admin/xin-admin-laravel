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
        Schema::create('sys_dict', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->comment('字典名称');
            $table->string('code', 100)->unique()->comment('字典编码');
            $table->string('describe', 500)->nullable()->comment('字典描述');
            $table->unsignedTinyInteger('status')->default(0)->comment('状态（0正常 1停用）');
            $table->unsignedInteger('sort')->default(0)->comment('排序');
            $table->timestamps();
            $table->comment('系统字典表');
        });

        Schema::create('sys_dict_item', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('dict_id')->index()->comment('所属字典ID');
            $table->string('label', 100)->comment('字典项标签');
            $table->string('value', 100)->comment('字典项值');
            $table->string('color', 50)->default('default')->comment('展示颜色');
            $table->unsignedTinyInteger('status')->default(0)->comment('状态（0正常 1停用）');
            $table->unsignedInteger('sort')->default(0)->comment('排序');
            $table->timestamps();
            $table->comment('系统字典项表');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sys_dict_item');
        Schema::dropIfExists('sys_dict');
    }
};
