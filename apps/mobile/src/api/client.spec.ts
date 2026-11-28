import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, resolveRequestUrl } from './client';

describe('接口基地址', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('未配置基地址时使用同源相对路径', () => {
    vi.stubEnv('VITE_API_BASE', '');
    expect(resolveRequestUrl('/api/classes')).toBe('/api/classes');
  });

  it('配置基地址后拼接到请求路径前', () => {
    vi.stubEnv('VITE_API_BASE', 'http://192.168.1.10:3100');
    expect(resolveRequestUrl('/api/courses')).toBe('http://192.168.1.10:3100/api/courses');
  });

  it('忽略基地址末尾多余的斜杠', () => {
    vi.stubEnv('VITE_API_BASE', 'http://192.168.1.10:3100/');
    expect(resolveRequestUrl('/api/classes')).toBe('http://192.168.1.10:3100/api/classes');
  });

  it('请求发往配置的基地址', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('VITE_API_BASE', 'http://192.168.1.10:3100');

    await api.getClasses();

    expect(fetchMock).toHaveBeenCalledWith('http://192.168.1.10:3100/api/classes', expect.anything());
  });

  it('后端不可达时抛出可理解的错误', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    await expect(api.getClasses()).rejects.toThrow('无法连接后台服务');
  });

  it('响应异常时保留状态码信息', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 500 })));

    await expect(api.getClasses()).rejects.toThrow('request failed: 500');
  });
});
