interface Rating{
    rate:number;
    count: number;
}

export interface Product{
    id?:string;
    title:string;
    price:number;
    category:string;
    description:string;
    image:string;
    qty:number;
    rating: number;
    subTotal: number;
}
