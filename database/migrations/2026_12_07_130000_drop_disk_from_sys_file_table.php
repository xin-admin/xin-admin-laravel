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
        if (Schema::hasColumn('sys_file', 'disk')) {
            Schema::table('sys_file', function (Blueprint $table) {
                $table->dropColumn('disk');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (! Schema::hasColumn('sys_file', 'disk')) {
            Schema::table('sys_file', function (Blueprint $table) {
                $table->string('disk', 20)->default('local')->after('channel')->comment('存储磁盘');
            });
        }
    }
};
