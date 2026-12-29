const endpoint = 'https://api.github.com/repos/riki-develop/riki-develop.github.io/actions/workflows/publish-youtube-highlights.yml/dispatches';

export async function dispatch(token, request = fetch) {
  if (!token?.trim()) throw new Error('Missing GH_DISPATCH_TOKEN');
  const response = await request(endpoint, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + token.trim(),
      'Content-Type': 'application/json',
      'User-Agent': 'united-football-times-scheduler',
      'X-GitHub-Api-Version': '2026-03-10',
    },
    body: JSON.stringify({ ref: 'master', inputs: { scheduled: true } }),
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('GitHub workflow dispatch HTTP ' + response.status);
  return response.status;
}

// No fetch handler. Only a Cloudflare Cron Trigger may dispatch the workflow.
export default {
  async scheduled(event, env) {
    const status = await dispatch(env.GH_DISPATCH_TOKEN);
    console.log({ event: 'workflow_dispatch', scheduledTime: event.scheduledTime, status });
  },
};
