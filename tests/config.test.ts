/**
 * config.ts 단위 테스트
 * - getDefaultConfig()가 올바른 기본값을 반환하는지 확인
 * - 설정 로드/저장은 파일 I/O가 포함되므로 통합 테스트에 가까움
 */
import { describe, it, expect, afterEach } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { getDefaultConfig, loadConfig, saveConfig } from '../src/config';

const tempDirs: string[] = [];

function createConfigPath(): string {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dmsk-config-'));
  tempDirs.push(tempDir);
  return path.join(tempDir, 'config.yaml');
}

afterEach(() => {
  for (const tempDir of tempDirs.splice(0)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('getDefaultConfig', () => {
  it('should return valid default config with required fields', () => {
    const config = getDefaultConfig();

    expect(config._config_version).toBe(3);
    expect(config.credentials).toBeDefined();
    expect(config.plan.speed_mbps).toBe(1000);
    expect(config.schedule.timezone).toBe('Asia/Seoul');
    expect(config.headless).toBe(true);
  });

  it('should have schedule with multi-attempt defaults', () => {
    const config = getDefaultConfig();

    expect(config.schedule.max_attempts).toBeGreaterThan(1);
    expect(config.schedule.retry_interval_minutes).toBeGreaterThan(0);
    expect(config.schedule.stop_on_complaint_success).toBe(true);
  });

  it('should load an older config without a Slack webhook', () => {
    const configPath = createConfigPath();
    fs.writeFileSync(
      configPath,
      [
        '_config_version: 3',
        'credentials:',
        '  id: test-id',
        '  password: test-password',
        'notification:',
        '  discord_webhook: discord-url',
        '  telegram_bot_token: telegram-token',
        '  telegram_chat_id: chat-id',
      ].join('\n'),
    );

    const config = loadConfig(configPath);

    expect(config.notification.slack_webhook).toBe('');
    expect(config.notification.discord_webhook).toBe('discord-url');
  });

  it('should save the Slack webhook alongside other notification settings', () => {
    const configPath = createConfigPath();
    const config = getDefaultConfig();
    config.notification.slack_webhook = 'https://hooks.slack.com/services/T/B/X';

    saveConfig(config, configPath);

    expect(fs.readFileSync(configPath, 'utf8')).toContain(
      'slack_webhook: https://hooks.slack.com/services/T/B/X',
    );
  });
});
