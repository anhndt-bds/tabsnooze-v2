document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('btn-tonight').addEventListener('click', () => snooze('tonight'));
    document.getElementById('btn-tomorrow').addEventListener('click', () => snooze('tomorrow'));
    document.getElementById('btn-weekend').addEventListener('click', () => snooze('weekend'));
});

async function snooze(type) {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs || tabs.length === 0) return;
    
    const tab = tabs[0];
    const targetTime = calculateTargetTime(type);
    const snoozeId = 'snooze_' + Date.now(); // Unique ID

    // Save metadata
    await chrome.storage.local.set({
        [snoozeId]: {
            url: tab.url,
            title: tab.title,
            snoozedAt: Date.now()
        }
    });

    // Create alarm
    await chrome.alarms.create(snoozeId, { when: targetTime });

    // Close tab and popup
    chrome.tabs.remove(tab.id);
    window.close();
}

function calculateTargetTime(type) {
    const now = new Date();
    const target = new Date(now);

    if (type === 'tonight') {
        // Tonight at 20:00 (8 PM)
        target.setHours(20, 0, 0, 0);
        
        // If it's already past 19:30, schedule for tomorrow 20:00 to avoid immediate reopen?
        // Or just +1 hour? The plan said "if past 19:30, schedule for +1 hour".
        // Let's refine: If now > 19:30, assume user means "later tonight" or "tomorrow night"?
        // Simpler for MVP: If target < now, add 1 day? Or follow plan strictness.
        // Plan: "If currently past 19:30, schedule for +1 hour"
        // Let's stick to the plan for better UX. E.g. if I snooze at 21:00, I probably don't want it at 20:00 today (past).
        if (now.getHours() >= 20 || (now.getHours() === 19 && now.getMinutes() >= 30)) {
             // Past 19:30, set to now + 1 hour
             return Date.now() + 60 * 60 * 1000;
        } else if (target.getTime() <= now.getTime()) { 
             // Should not happen with logic above unless exactly between logic gaps, but safe fallback
             target.setDate(target.getDate() + 1);
        }
    } else if (type === 'tomorrow') {
        // Tomorrow at 09:00
        target.setDate(target.getDate() + 1);
        target.setHours(9, 0, 0, 0);
    } else if (type === 'weekend') {
        // Next Saturday at 09:00
        // 0=Sun, 1=Mon ... 6=Sat
        const currentDay = now.getDay();
        const daysUntilSaturday = (6 - currentDay + 7) % 7;
        
        // If today is Saturday, aim for NEXT Saturday (7 days), unless it's strictly "next weekend".
        // Usually "weekend" on a Saturday means "tomorrow (Sunday)" or "next week".
        // Plan says: "If today is Saturday, schedule for next Saturday".
        let addDays = daysUntilSaturday;
        if (addDays === 0) {
            addDays = 7;
        }
        
        target.setDate(target.getDate() + addDays);
        target.setHours(9, 0, 0, 0);
    }

    return target.getTime();
}
