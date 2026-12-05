/**
 * 설정 마이그레이션의 Windows 스케줄 재등록 회귀 테스트
 * - Windows에서는 자동 작업을 먼저 지우지 않고 install이 기존 작업을 안전하게 갱신하게 한다.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const removeSchedule = vi.fn();
const installSchedule = vi.fn();
const getPlatform = vi.fn(() => 'windows' as const);
const prompt = vi.fn();
const configPath = path.join(os.tmpdir(), `dmsk-migration-${process.pid}.yaml`);

vi.mock('../src/scheduler', () => ({ getPlatform, installSchedule, removeSchedule }));
vi.mock('inquirer', () => ({ default: { prompt } }));

describe('checkAndRunMigrations on Windows', () => {
  beforeEach(() => {
    removeSchedule.mockReset();
    installSchedule.mockReset();
    prompt.mockReset();
  });

  afterEach(() => {
    fs.rmSync(configPath, { force: true });
  });

  it('does not remove the existing schedule before Windows reinstall', async () => {
    const { checkAndRunMigrations } = await import('../src/migration');
    prompt
      .mockResolvedValueOnce({ apply: true })
      .mockResolvedValueOnce({ reinstall: true });

    await checkAndRunMigrations(
      {
        _config_version: 2,
        credentials: { id: 'id', password: 'password' },
        phone: '01012345678',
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
      },
      configPath,
      { interactive: true },
    );

    expect(removeSchedule).not.toHaveBeenCalled();
    expect(installSchedule).toHaveBeenCalledTimes(1);
  });
});
