import { SaleDetail } from "./saledetail";

export interface Sale {
    Id: string;
    AccountId: string;
    InvoiceCode: string;
    Name:string;
    ImageUrl:string;
    UnitPrice: number;
    IsOnline:boolean;
    Total:number;
    FinalizeSale:boolean;
    SaleType:string;
    OpenWorkTurnId:string;
    Description:string;
    Detail: SaleDetail[];
}
