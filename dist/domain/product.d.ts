export interface Product {
    readonly id: string;
    readonly name: string;
    readonly description: string;
    readonly priceCents: number;
    readonly stock: number;
    readonly category: string;
    readonly createdAt: string;
    readonly updatedAt: string;
}
export interface ProductListItem {
    readonly id: string;
    readonly name: string;
    readonly description: string;
    readonly priceCents: number;
    readonly stock: number;
    readonly category: string;
}
export interface ProductListResult {
    readonly items: readonly ProductListItem[];
    readonly cacheHit: boolean;
}
//# sourceMappingURL=product.d.ts.map