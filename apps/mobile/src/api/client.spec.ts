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

    await expect(api.getClasses()).rejects.toThrow('服务端错误（500）');
  });

  it('优先使用服务端返回的错误说明', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: '一个分组最多 3 个片段' }), { status: 400 })),
    );

    await expect(api.getClasses()).rejects.toThrow('一个分组最多 3 个片段');
  });

  it('配置多个候选地址时按顺序回退到可用的一个', async () => {
    vi.stubEnv('VITE_API_BASE', 'http://10.0.0.9:3100,http://192.168.1.10:3100');
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValue(new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    await api.getClasses();

    const urls = fetchMock.mock.calls.map((call) => call[0]);
    expect(urls).toContain('http://10.0.0.9:3100/api/classes');
    expect(urls).toContain('http://192.168.1.10:3100/api/classes');
  });

  it('HTTP 错误不回退到下一个候选地址', async () => {
    vi.stubEnv('VITE_API_BASE', 'http://10.0.0.9:3100,http://192.168.1.10:3100');
    const fetchMock = vi.fn().mockResolvedValue(new Response('', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.getClasses()).rejects.toThrow('服务端错误（500）');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
