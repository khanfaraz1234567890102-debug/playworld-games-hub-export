export const access = 'public';
export const methods = ['GET'];

export default async function (req, res) {
  const slug = String(req.query?.slug || '').trim();
  if (!/^[a-z0-9][a-z0-9-]{0,100}$/i.test(slug)) {
    return res.status(400).json({ checked:false, reachable:null, error:'A valid game listing ID is required.' });
  }

  const url = 'https://foundplay.io/games/' + encodeURIComponent(slug);
  try {
    const response = await fetch(url, {
      method:'HEAD',
      timeout_ms:8000,
      redirect:'follow',
      headers:{ 'User-Agent':'PlayWorldGamesHub/1.0 (link checker)' }
    });
    const reachable = response.status === 404 || response.status === 410
      ? false
      : response.status >= 200 && response.status < 400
        ? true
        : null;
    return res.status(200).json({
      checked:true,
      reachable,
      status:response.status,
      checkedAt:new Date().toISOString(),
      message:reachable === true
        ? 'The game listing responded successfully.'
        : reachable === false
          ? 'The game listing appears to be missing or removed.'
          : 'The host responded, but its availability could not be confirmed automatically.'
    });
  } catch {
    return res.status(200).json({
      checked:true,
      reachable:null,
      status:null,
      checkedAt:new Date().toISOString(),
      message:'The listing could not be checked right now. This may be a temporary network issue.'
    });
  }
}