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
        Schema::create('sys_notice', function (Blueprint $table) {
            $table->id();
            $table->string('title', 100)->comment('公告标题');
            $table->unsignedTinyInteger('type')->default(1)->index()->comment('公告类型（1通知 2公告）');
            $table->longText('content')->nullable()->comment('公告内容');
            $table->unsignedTinyInteger('status')->default(0)->index()->comment('公告状态（0正常 1关闭）');
            $table->unsignedBigInteger('creator_id')->nullable()->index()->comment('创建人ID');
            $table->string('remark', 255)->nullable()->comment('备注');
            $table->timestamps();
            $table->comment('通知公告表');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sys_notice');
    }
};
