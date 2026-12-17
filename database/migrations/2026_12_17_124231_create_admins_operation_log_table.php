<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('admins_operation_log', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('admin_id')->default(0)->comment('操作管理员ID');
            $table->string('username', 50)->default('')->comment('操作账号');
            $table->string('nickname', 50)->default('')->comment('操作人昵称');
            $table->string('module', 64)->default('')->comment('操作模块');
            $table->string('action', 100)->default('')->comment('操作内容');
            $table->string('method', 10)->default('')->comment('请求方式');
            $table->string('route_name', 120)->default('')->comment('路由名称');
            $table->string('path', 255)->default('')->comment('请求路径');
            $table->string('ip', 60)->default('')->comment('操作IP');
            $table->string('location', 255)->default('')->comment('操作地点');
            $table->string('browser', 100)->default('')->comment('浏览器');
            $table->string('os', 100)->default('')->comment('操作系统');
            $table->string('user_agent', 500)->default('')->comment('User-Agent');
            $table->longText('request_params')->nullable()->comment('请求参数(脱敏JSON)');
            $table->unsignedSmallInteger('response_code')->default(200)->comment('HTTP状态码');
            $table->unsignedTinyInteger('status')->default(1)->comment('操作状态（1成功 0失败）');
            $table->text('error_message')->nullable()->comment('错误信息');
            $table->unsignedInteger('duration_ms')->default(0)->comment('耗时(ms)');
            $table->timestamp('operated_at')->useCurrent()->comment('操作时间');
            $table->index('operated_at');
            $table->index(['admin_id', 'operated_at']);
            $table->index(['module', 'operated_at']);
            $table->index(['status', 'operated_at']);
            $table->comment('后台管理员操作日志表');
        });

        Schema::table('admins_login_record', function (Blueprint $table) {
            $table->index('login_time');
            $table->index(['user_id', 'login_time']);
            $table->index(['status', 'login_time']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('admins_login_record', function (Blueprint $table) {
            $table->dropIndex(['login_time']);
            $table->dropIndex(['user_id', 'login_time']);
            $table->dropIndex(['status', 'login_time']);
        });

        Schema::dropIfExists('admins_operation_log');
    }
};
