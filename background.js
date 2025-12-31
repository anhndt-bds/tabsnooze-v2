chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name.startsWith('snooze_')) {
        restoreTab(alarm.name);
    }
});

async function restoreTab(snoozeId) {
    const data = await chrome.storage.local.get(snoozeId);
    if (data && data[snoozeId]) {
        const { url } = data[snoozeId];

        // Create the tab
        chrome.tabs.create({ url: url, active: true });

        // Cleanup storage
        chrome.storage.local.remove(snoozeId);

        // Notification (optional, but good for UX so user knows why a tab opened)
        // Leaving out for MVP unless requested, but simple to create tab is enough.
    }
}
