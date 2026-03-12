const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dns = require('dns').promises;
const net = require('net');

const app = express();
app.use(cors());
app.use(helmet());
app.use(express.json());

// --- Disposable Email Domains (top 200+) ---
const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com','guerrillamail.com','tempmail.com','throwaway.email','yopmail.com',
  'sharklasers.com','guerrillamailblock.com','grr.la','dispostable.com','mailnesia.com',
  'maildrop.cc','discard.email','trashmail.com','temp-mail.org','fakeinbox.com',
  'emailondeck.com','getnada.com','mohmal.com','mailcatch.com','mintemail.com',
  'tempail.com','tempr.email','10minutemail.com','33mail.com','mailforspam.com',
  'safetymail.info','trashmail.net','trashmail.me','binkmail.com','bobmail.info',
  'chammy.info','devnullmail.com','dfgh.net','dodgeit.com','einrot.com',
  'emailgo.de','emailmiser.com','emailsensei.com','emailtemporario.com.br',
  'ephemail.net','etranquil.com','etranquil.net','etranquil.org','filzmail.com',
  'getairmail.com','greensloth.com','harakirimail.com','hmamail.com','imstations.com',
  'incognitomail.org','jetable.org','kasmail.com','koszmail.pl','kurzepost.de',
  'letthemeatspam.com','lhsdv.com','lookugly.com','lr78.com','maileater.com',
  'mailexpire.com','mailfreeonline.com','mailguard.me','mailhazard.com','mailhz.me',
  'mailimate.com','mailinater.com','mailismagic.com','mailnator.com','mailnull.com',
  'mailshell.com','mailsiphon.com','mailslite.com','mailtemporaire.com','mailtemporaire.fr',
  'mailtrash.net','mailzilla.com','mailzilla.org','mbx.cc','mega.zik.dj',
  'meltmail.com','mytempemail.com','nomail.xl.cx','nospam.ze.tc','nospamfor.us',
  'nowmymail.com','objectmail.com','obobbo.com','odaymail.com','onewaymail.com',
  'pjjkp.com','proxymail.eu','rcpt.at','reallymymail.com','recode.me',
  'regbypass.com','rmqkr.net','royal.net','safersignup.de','safetypost.de',
  'sandelf.de','saynotospams.com','scatmail.com','skeefmail.com','slaskpost.se',
  'slipry.net','sogetthis.com','sohu.com','soodonims.com','spam4.me',
  'spamavert.com','spambob.com','spambob.net','spambob.org','spambox.us',
  'spamcero.com','spamday.com','spamex.com','spamfree24.com','spamfree24.de',
  'spamfree24.eu','spamfree24.info','spamfree24.net','spamfree24.org','spamgoes.in',
  'spamgourmet.com','spamherelots.com','spamhereplease.com','spamhole.com','spamify.com',
  'spaminator.de','spamkill.info','spaml.com','spaml.de','spammotel.com',
  'spamobox.com','spamoff.de','spamslicer.com','spamspot.com','spamstack.net',
  'spamthis.co.uk','spamtrail.com','superrito.com','teleworm.us','thankyou2010.com',
  'thisisnotmyrealemail.com','throwawayemailaddress.com','tittbit.in','tradermail.info',
  'turual.com','twinmail.de','tyldd.com','uggsrock.com','upliftnow.com',
  'uplipht.com','venompen.com','veryrealloemail.com','viditag.com','vomoto.com',
  'vpn.st','wasteland.rfc822.org','webemail.me','weg-werf-email.de','wegwerfadresse.de',
  'wegwerfemail.com','wegwerfemail.de','wegwerfmail.de','wegwerfmail.net','wegwerfmail.org',
  'wuzupmail.net','xagloo.com','xemaps.com','xents.com','xjoi.com',
  'yapped.net','yep.it','yogamaven.com','yopmail.fr','yuurok.com',
  'zehnminutenmail.de','zippymail.info','zoaxe.com','zoemail.org',
  'guerrillamail.info','guerrillamail.net','guerrillamail.org','guerrillamail.de',
  'maildrop.cc','10minutemail.net','tempinbox.com','burnermail.io','temp-mail.io'
]);

// --- Role-based Prefixes ---
const ROLE_PREFIXES = [
  'admin','info','support','sales','contact','help','office','team',
  'hello','noreply','no-reply','postmaster','webmaster','abuse','billing',
  'marketing','hr','careers','press','media','security','compliance'
];

// --- Free Provider Domains ---
const FREE_PROVIDERS = new Set([
  'gmail.com','yahoo.com','hotmail.com','outlook.com','aol.com','icloud.com',
  'mail.com','protonmail.com','zoho.com','yandex.com','gmx.com','gmx.net',
  'live.com','msn.com','yahoo.co.uk','yahoo.co.in','hotmail.co.uk',
  'me.com','mac.com','proton.me','tutanota.com','fastmail.com'
]);

// --- Common Typo Suggestions ---
const DOMAIN_TYPOS = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com',
  'gamil.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gnail.com': 'gmail.com',
  'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com',
  'yahooo.com': 'yahoo.com', 'yaho.com': 'yahoo.com', 'yaoo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com', 'yahoo.cm': 'yahoo.com',
  'hotmai.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmil.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com', 'hotamil.com': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outloo.com': 'outlook.com', 'outlool.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'iclod.com': 'icloud.com', 'icloud.con': 'icloud.com',
  'protonmal.com': 'protonmail.com'
};

// --- Validation Functions ---

function validateFormat(email) {
  const regex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return regex.test(email) && email.length <= 254;
}

function extractParts(email) {
  const [local, domain] = email.toLowerCase().split('@');
  return { local, domain };
}

async function checkMX(domain) {
  try {
    const records = await dns.resolveMx(domain);
    if (records && records.length > 0) {
      return {
        hasMX: true,
        records: records.sort((a, b) => a.priority - b.priority).slice(0, 5).map(r => ({
          exchange: r.exchange,
          priority: r.priority
        }))
      };
    }
    return { hasMX: false, records: [] };
  } catch (err) {
    return { hasMX: false, records: [], error: err.code };
  }
}

async function checkDomain(domain) {
  try {
    const addresses = await dns.resolve4(domain);
    return { exists: true, addresses: addresses.slice(0, 3) };
  } catch (err) {
    try {
      const addresses = await dns.resolve6(domain);
      return { exists: true, addresses: addresses.slice(0, 3) };
    } catch (err2) {
      return { exists: false };
    }
  }
}

function checkDisposable(domain) {
  return DISPOSABLE_DOMAINS.has(domain);
}

function checkRole(local) {
  return ROLE_PREFIXES.some(prefix => local === prefix || local.startsWith(prefix + '.'));
}

function checkFreeProvider(domain) {
  return FREE_PROVIDERS.has(domain);
}

function checkTypo(domain) {
  return DOMAIN_TYPOS[domain] || null;
}

function calculateScore(results) {
  let score = 100;
  
  if (!results.format.valid) return 0;
  if (!results.domain.exists) score -= 50;
  if (!results.mx.hasMX) score -= 40;
  if (results.disposable) score -= 30;
  if (results.role) score -= 10;
  if (results.typo) score -= 20;
  
  return Math.max(0, Math.min(100, score));
}

// --- API Routes ---

// Health check
app.get('/', (req, res) => {
  res.json({
    name: 'Email Validator API',
    version: '1.0.0',
    endpoints: {
      validate: 'POST /validate',
      validateSingle: 'GET /validate/:email',
      bulk: 'POST /validate/bulk',
      health: 'GET /health'
    }
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Single validation via GET
app.get('/validate/:email', async (req, res) => {
  try {
    const result = await validateEmail(req.params.email);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Single validation via POST
app.post('/validate', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });
    const result = await validateEmail(email);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Bulk validation
app.post('/validate/bulk', async (req, res) => {
  try {
    const { emails } = req.body;
    if (!emails || !Array.isArray(emails)) {
      return res.status(400).json({ error: 'Array of emails is required' });
    }
    if (emails.length > 100) {
      return res.status(400).json({ error: 'Maximum 100 emails per request' });
    }
    
    const results = await Promise.all(emails.map(email => validateEmail(email)));
    
    const summary = {
      total: results.length,
      valid: results.filter(r => r.score >= 70).length,
      risky: results.filter(r => r.score >= 40 && r.score < 70).length,
      invalid: results.filter(r => r.score < 40).length
    };
    
    res.json({ summary, results });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- Core Validation ---

async function validateEmail(email) {
  const trimmed = (email || '').trim().toLowerCase();
  
  if (!trimmed) throw new Error('Email is required');
  
  const formatValid = validateFormat(trimmed);
  
  if (!formatValid) {
    return {
      email: trimmed,
      valid: false,
      score: 0,
      verdict: 'invalid',
      checks: {
        format: { valid: false, reason: 'Invalid email format' }
      }
    };
  }
  
  const { local, domain } = extractParts(trimmed);
  
  const [mx, domainCheck] = await Promise.all([
    checkMX(domain),
    checkDomain(domain)
  ]);
  
  const disposable = checkDisposable(domain);
  const role = checkRole(local);
  const freeProvider = checkFreeProvider(domain);
  const typo = checkTypo(domain);
  
  const results = {
    format: { valid: true },
    domain: domainCheck,
    mx,
    disposable,
    role,
    typo
  };
  
  const score = calculateScore(results);
  
  let verdict = 'valid';
  if (score < 40) verdict = 'invalid';
  else if (score < 70) verdict = 'risky';
  
  return {
    email: trimmed,
    valid: score >= 70,
    score,
    verdict,
    checks: {
      format: { valid: true },
      domain: {
        exists: domainCheck.exists,
        ...(domainCheck.addresses && { addresses: domainCheck.addresses })
      },
      mx: {
        hasMX: mx.hasMX,
        records: mx.records
      },
      disposable,
      role,
      freeProvider,
      ...(typo && { suggestedDomain: typo })
    }
  };
}

// --- Start Server ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Email Validator API running on port ${PORT}`);
});

module.exports = app;
