<?php

namespace App\Support;

use Illuminate\Console\Events\CommandFinished;
use Laravel\Boost\Contracts\SupportsMcp;
use Laravel\Boost\Install\AgentsDetector;
use Laravel\Boost\Support\Config;

class BoostExtraMcpSync
{
    /**
     * @var array<int, string>
     */
    public const TRIGGER_COMMANDS = [
        'boost:install',
        'boost:update',
    ];

    public function __construct(
        private readonly AgentsDetector $agentsDetector,
        private readonly Config $config,
    ) {}

    /**
     * Determine whether the finished Artisan command should trigger MCP sync.
     */
    public static function shouldHandle(CommandFinished $event): bool
    {
        return $event->exitCode === 0
            && in_array($event->command, self::TRIGGER_COMMANDS, true);
    }

    /**
     * Sync configured extra MCP servers after a Boost install/update command completes.
     */
    public function handle(CommandFinished $event): void
    {
        if (! self::shouldHandle($event)) {
            return;
        }

        $this->sync();
    }

    /**
     * Install all configured extra MCP servers for each selected Boost agent.
     */
    public function sync(): void
    {
        if (! $this->config->isValid() || ! $this->config->getMcp()) {
            return;
        }

        /** @var array<string, array{command?: string, args?: array<int, string>, env?: array<string, string>, url?: string}> $servers */
        $servers = config('boost.extra_mcp_servers', []);

        if ($servers === []) {
            return;
        }

        $selectedAgents = $this->config->getAgents();

        foreach ($this->agentsDetector->getAgents() as $agent) {
            if (! $agent instanceof SupportsMcp || ! in_array($agent->name(), $selectedAgents, true)) {
                continue;
            }

            $this->installServersForAgent($agent, $servers);
        }
    }

    /**
     * @param  array<string, array{command?: string, args?: array<int, string>, env?: array<string, string>, url?: string}>  $servers
     */
    private function installServersForAgent(SupportsMcp $agent, array $servers): void
    {
        foreach ($servers as $key => $server) {
            if ($key === '') {
                continue;
            }

            $url = $server['url'] ?? '';

            if ($url !== '') {
                $agent->installHttpMcp($key, $url);

                continue;
            }

            $command = $server['command'] ?? '';

            if ($command === '') {
                continue;
            }

            $agent->installMcp(
                $key,
                $command,
                array_values($server['args'] ?? []),
                $server['env'] ?? [],
            );
        }
    }
}
