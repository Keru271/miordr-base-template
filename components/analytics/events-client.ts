export type StorefrontEventName =
  | 'page_view'
  | 'product_view'
  | 'collection_view'
  | 'search_performed'
  | 'add_to_cart'
  | 'remove_from_cart';

interface MiordrClientOptions {
  endpoint: string;
  contextType: 'storefront';
  storeId: string | null;
  consent: { analytics: boolean };
}

export class MiordrEventsClient {
  private analyticsConsent: boolean;
  private destroyed = false;

  constructor(private readonly options: MiordrClientOptions) {
    this.analyticsConsent = options.consent.analytics;
  }

  setConsent(consent: { analytics: boolean }): void {
    this.analyticsConsent = consent.analytics;
  }

  track(eventName: StorefrontEventName, properties: Record<string, unknown> = {}): void {
    if (this.destroyed || !this.analyticsConsent) return;

    void fetch(this.options.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventName,
        properties,
        contextType: this.options.contextType,
        storeId: this.options.storeId,
      }),
    }).catch((error: unknown) => {
      console.error('Failed to send storefront analytics event:', error);
    });
  }

  destroy(): void {
    this.destroyed = true;
  }
}

export function createMiordrClient(options: MiordrClientOptions): MiordrEventsClient {
  return new MiordrEventsClient(options);
}
