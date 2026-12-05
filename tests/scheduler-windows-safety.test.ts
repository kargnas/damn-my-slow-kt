/**
 * Windows 작업 교체 순서 회귀 테스트
 * - 기존 수동 작업 삭제가 실패하면 새 자동 작업을 먼저 등록하지 않아 중복 실행을 막는다.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const execFileSync = vi.fn();

vi.mock('child_process', async () => {
  const actual = await vi.importActual<typeof import('child_process')>('child_process');
  return { ...actual, execFileSync };
});

describe('installWindows replacement order', () => {
  beforeEach(() => {
    execFileSync.mockReset();
  });

  it('removes approved manual tasks before registering a new automatic task', async () => {
    const { installWindows, WINDOWS_TASK_DESCRIPTION, WINDOWS_TASK_NAME, WINDOWS_TASK_PATH } = await import('../src/scheduler');
    const auto = {
      name: WINDOWS_TASK_NAME,
      path: WINDOWS_TASK_PATH,
      description: WINDOWS_TASK_DESCRIPTION,
      actions: ['node.exe old run'],
    };
    const manual = {
      name: 'Manual task',
      path: '\\Custom\\',
      description: '사용자 작업',
      actions: ['damn-my-slow-kt run'],
    };
    const calls: Array<{ file: string; args: string[] }> = [];
    execFileSync.mockImplementation((file: string, args: string[]) => {
      calls.push({ file, args });
      if (calls.length === 1) return JSON.stringify([auto, manual]);
      throw new Error('access denied');
    });

    const config = {
      _config_version: 3,
      credentials: { id: '', password: '' },
      phone: '',
      plan: { speed_mbps: 1000 },
      schedule: {
        time: '04:00',
        timezone: 'Asia/Seoul',
        max_attempts: 1,
        retry_interval_minutes: 120,
        stop_on_complaint_success: true,
      },
      notification: { discord_webhook: '', telegram_bot_token: '', telegram_chat_id: '' },
      headless: true,
      db_path: '/tmp/history.db',
    };

    expect(() => installWindows(config, '/tmp/config.yaml', { replaceManualTasks: [manual] })).toThrow(/access denied/);
    expect(calls).toHaveLength(2);
    const secondScript = Buffer.from(calls[1].args[calls[1].args.indexOf('-EncodedCommand') + 1], 'base64').toString('utf16le');
    expect(secondScript).toContain('Unregister-ScheduledTask');
    expect(secondScript).not.toContain('Register-ScheduledTask');
  });
});
