import { db } from 'hatchable';

export const access = 'public';
export const methods = ['GET'];

export default async function (req, res) {
  try {
    const result = await db.query(
      "SELECT COUNT(*)::int AS checked, COUNT(*) FILTER (WHERE reachable = true)::int AS reachable, COUNT(*) FILTER (WHERE reachable = false)::int AS missing, COUNT(*) FILTER (WHERE reachable IS NULL)::int AS uncertain, MAX(checked_at) AS last_checked FROM playworld_link_audits"
    );
    const row = result.rows?.[0] || {};
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
    return res.json({
      checked: Number(row.checked) || 0,
      reachable: Number(row.reachable) || 0,
      missing: Number(row.missing) || 0,
      uncertain: Number(row.uncertain) || 0,
      lastChecked: row.last_checked ? new Date(row.last_checked).toISOString() : null,
      note: 'A successful HTTP response confirms that the listing page responded during the check; it does not guarantee the game itself will launch.'
    });
  } catch (error) {
    console.warn('PlayWorld link audit summary unavailable:', String(error));
    return res.status(503).json({ error: 'Link audit summary is temporarily unavailable.' });
  }
}