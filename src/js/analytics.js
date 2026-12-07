export function trackEvent(event, parameters) {
  window.dataLayer?.push({ ...parameters, event });
}
