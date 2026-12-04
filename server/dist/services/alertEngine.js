import { storage } from './storageService.js';
export async function evaluateActiveAlerts(quotes) {
    const activeAlerts = await storage.getAlerts();
    if (activeAlerts.length === 0)
        return [];
    const quoteMap = new Map(quotes.map((q) => [q.symbol.toUpperCase(), q]));
    const triggeredList = [];
    for (const alert of activeAlerts) {
        if (!alert.isActive || alert.triggered)
            continue;
        const quote = quoteMap.get(alert.symbol.toUpperCase());
        if (!quote)
            continue;
        let hit = false;
        switch (alert.alertType) {
            case 'PRICE_ABOVE':
                hit = quote.price >= alert.targetValue;
                break;
            case 'PRICE_BELOW':
                hit = quote.price <= alert.targetValue;
                break;
            case 'PCT_UP':
                hit = quote.changePercent >= alert.targetValue;
                break;
            case 'PCT_DOWN':
                hit = quote.changePercent <= -Math.abs(alert.targetValue);
                break;
        }
        if (hit) {
            const updated = await storage.markAlertTriggered(alert.id, quote.price);
            if (updated)
                triggeredList.push(updated);
        }
    }
    return triggeredList;
}
