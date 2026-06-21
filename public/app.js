const statusEl = document.getElementById('status');
const hintEl = document.getElementById('hint');
const progressBar = document.getElementById('progressBar');
const retryButton = document.getElementById('retryButton');
const stepCollect = document.getElementById('step-collect');
const stepDiscord = document.getElementById('step-discord');
const stepTwitter = document.getElementById('step-twitter');

/**
 * Updates the visible step state.
 * @param {HTMLElement} step
 * @param {'active' | 'done'} state
 */
function setStepState(step, state) {
  step.classList.remove('active', 'done');
  step.classList.add(state);
}

/**
 * Runs the full UI flow: collect, Discord, then Twitter redirect.
 */
async function runFlow() {
  retryButton.classList.add('hidden');
  progressBar.style.width = '10%';
  statusEl.textContent = 'Collecting system information...';
  hintEl.textContent = 'Please wait while we gather your device details.';

  for (const step of [stepCollect, stepDiscord, stepTwitter]) {
    step.classList.remove('active', 'done');
  }

  setStepState(stepCollect, 'active');

  try {
    const settingsResponse = await fetch('/api/settings');
    const settings = await settingsResponse.json();

    progressBar.style.width = '35%';
    setStepState(stepCollect, 'done');
    setStepState(stepDiscord, 'active');
    statusEl.textContent = settings.discordConfigured
      ? 'Sending report to Discord...'
      : 'Finishing report...';

    const collectResponse = await fetch('/api/collect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    const result = await collectResponse.json();

    if (!collectResponse.ok || !result.success) {
      throw new Error(result.message || 'Failed to collect system information.');
    }

    progressBar.style.width = '75%';
    setStepState(stepDiscord, 'done');
    setStepState(stepTwitter, 'active');

    if (result.discordSent && result.channelName) {
      statusEl.textContent = `Report sent to #${result.channelName}.`;
    } else {
      statusEl.textContent = 'Report collected successfully.';
    }

    const redirectUrl = result.redirectUrl || settings.twitterRedirectUrl || 'https://x.com';
    hintEl.textContent = 'Redirecting you to Twitter...';
    progressBar.style.width = '100%';
    setStepState(stepTwitter, 'done');

    window.setTimeout(() => {
      window.location.href = redirectUrl;
    }, 1800);
  } catch (error) {
    progressBar.style.width = '0%';
    statusEl.textContent = 'Something went wrong.';
    hintEl.textContent = error.message || 'Please try again.';
    retryButton.classList.remove('hidden');
  }
}

retryButton.addEventListener('click', runFlow);
runFlow();
