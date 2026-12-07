<?php

use Illuminate\Console\Events\CommandFinished;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\File;
use Laravel\Boost\Support\Config;
use Symfony\Component\Console\Input\ArrayInput;
use Symfony\Component\Console\Output\NullOutput;
use Tests\TestCase;

uses(TestCase::class);

beforeEach(function () {
    $this->tempMcpRelativePath = 'storage/framework/testing/boost-extra-mcp-test.json';
    $this->tempMcpFullPath = base_path($this->tempMcpRelativePath);

    File::delete($this->tempMcpFullPath);
    config()->set('boost.agents.antigravity.mcp_config_path', $this->tempMcpRelativePath);
});

afterEach(function () {
    File::delete($this->tempMcpFullPath);
});

function fakeBoostConfig(bool $valid = true, bool $mcp = true, array $agents = ['antigravity']): void
{
    $boostConfig = Mockery::mock(Config::class);
    $boostConfig->shouldReceive('isValid')->andReturn($valid);
    $boostConfig->shouldReceive('getMcp')->andReturn($mcp);
    $boostConfig->shouldReceive('getAgents')->andReturn($agents);

    app()->instance(Config::class, $boostConfig);
}

test('it syncs configured extra mcp servers after boost install or update succeeds', function (string $command) {
    fakeBoostConfig(valid: true, mcp: true, agents: ['antigravity']);

    File::ensureDirectoryExists(dirname($this->tempMcpFullPath));
    File::put($this->tempMcpFullPath, json_encode([
        'mcpServers' => [
            'laravel-boost' => [
                'command' => 'php',
                'args' => ['artisan', 'boost:mcp'],
            ],
        ],
    ], JSON_PRETTY_PRINT));

    config()->set('boost.extra_mcp_servers', [
        'antd' => [
            'command' => 'npx',
            'args' => ['-y', '@ant-design/cli', 'mcp'],
            'env' => [],
        ],
        'docs-http' => [
            'url' => 'https://example.com/mcp',
        ],
    ]);

    Event::dispatch(new CommandFinished($command, new ArrayInput([]), new NullOutput, 0));

    $written = json_decode(File::get($this->tempMcpFullPath), true);

    expect($written['mcpServers'])
        ->toHaveKey('laravel-boost')
        ->and($written['mcpServers']['antd'])->toBe([
            'command' => 'npx',
            'args' => ['-y', '@ant-design/cli', 'mcp'],
        ])
        ->and($written['mcpServers']['docs-http'])->toBe([
            'type' => 'http',
            'url' => 'https://example.com/mcp',
        ]);
})->with(['boost:install', 'boost:update']);

test('it ignores unrelated commands and failed boost commands', function (string $command, int $exitCode) {
    fakeBoostConfig(valid: true, mcp: true, agents: ['antigravity']);

    Event::dispatch(new CommandFinished($command, new ArrayInput([]), new NullOutput, $exitCode));

    expect(File::exists($this->tempMcpFullPath))->toBeFalse();
})->with([
    'unrelated command' => ['cache:clear', 0],
    'failed boost:install' => ['boost:install', 1],
    'failed boost:update' => ['boost:update', 1],
]);

test('it skips syncing when mcp is disabled or agent is not selected', function (bool $valid, bool $mcp, array $agents) {
    fakeBoostConfig(valid: $valid, mcp: $mcp, agents: $agents);

    Event::dispatch(new CommandFinished('boost:update', new ArrayInput([]), new NullOutput, 0));

    expect(File::exists($this->tempMcpFullPath))->toBeFalse();
})->with([
    'invalid boost config' => [false, true, ['antigravity']],
    'mcp disabled' => [true, false, ['antigravity']],
    'agent not selected' => [true, true, []],
]);
