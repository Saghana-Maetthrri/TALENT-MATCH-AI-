// Vercel Node.js Function: /api/talentmatch
// Proxies browser requests to the Google Apps Script web app without browser CORS issues.
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, message: 'Use POST for this endpoint.' });
  }

  const scriptUrl = process.env.APPS_SCRIPT_URL;
  const apiKey = process.env.TALENTMATCH_API_KEY;
  if (!scriptUrl || !apiKey) {
    return res.status(500).json({
      success: false,
      message: 'Missing APPS_SCRIPT_URL or TALENTMATCH_API_KEY in Vercel Environment Variables.'
    });
  }

  let request = req.body;
  if (typeof request === 'string') {
    try { request = JSON.parse(request); }
    catch (_) { return res.status(400).json({ success: false, message: 'Request body must be valid JSON.' }); }
  }
  if (!request || typeof request.fnName !== 'string' || !Array.isArray(request.args)) {
    return res.status(400).json({ success: false, message: 'Expected { fnName, args } in the request body.' });
  }

  try {
    const upstream = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey: apiKey,
        fnName: request.fnName,
        args: request.args
      }),
      redirect: 'follow'
    });

    const raw = await upstream.text();
    let data;
    try { data = JSON.parse(raw); }
    catch (_) {
      return res.status(502).json({
        success: false,
        message: 'Google Apps Script did not return JSON. Check that the Web App deployment is accessible to Anyone and that APPS_SCRIPT_URL ends in /exec.'
      });
    }

    return res.status(200).json(data);
  } catch (error) {
    return res.status(502).json({
      success: false,
      message: 'Could not reach Google Apps Script: ' + (error && error.message ? error.message : String(error))
    });
  }
};
