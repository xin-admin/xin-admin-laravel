<?php

namespace App\Events;

use App\Models\System\Notice;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class AdminNoticeChanged implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    /**
     * @param  'created'|'updated'|'closed'|'deleted'  $action
     * @param  array<string, mixed>|null  $notice
     * @param  list<int>  $deletedIds
     */
    public function __construct(
        public readonly string $action,
        public readonly ?array $notice = null,
        public readonly array $deletedIds = [],
    ) {}

    /**
     * @return list<Channel>
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel('admin.notices'),
        ];
    }

    public function broadcastAs(): string
    {
        return 'notice.changed';
    }

    /**
     * @return array{
     *     action: 'created'|'updated'|'closed'|'deleted',
     *     notice: array<string, mixed>|null,
     *     deleted_ids: list<int>
     * }
     */
    public function broadcastWith(): array
    {
        return [
            'action' => $this->action,
            'notice' => $this->notice,
            'deleted_ids' => $this->deletedIds,
        ];
    }

    /**
     * 将 Notice 模型序列化为前端 NoticeRecord 一致的数据结构
     *
     * @return array<string, mixed>
     */
    public static function serializeNotice(Notice $notice): array
    {
        $notice->loadMissing('creator:id,username,nickname');

        return [
            'id' => $notice->id,
            'title' => $notice->title,
            'type' => $notice->type,
            'content' => $notice->content,
            'status' => $notice->status,
            'creator_id' => $notice->creator_id,
            'creator_name' => $notice->creator_name,
            'remark' => $notice->remark,
            'created_at' => $notice->created_at?->toISOString(),
            'updated_at' => $notice->updated_at?->toISOString(),
        ];
    }
}
