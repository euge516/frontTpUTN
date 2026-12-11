import { Routes } from '@angular/router';
import { ProductFormComponent } from '@features/products/product-form/product-form.component';
import { authGuardGuard } from './guards/auth-guard.guard';
import { roleGuard } from './guards/role.guard';
import { menuAccessGuard } from './guards/menu-access.guard';
import { LayoutShellComponent } from './layout/layout-shell/layout-shell.component';
import SupplierListComponent from './modules/suppliers/supplier-list/supplier-list.component';
import { PresentationsComponent } from './modules/presentations/presentations.component';
import { ADMIN_ROLES, CLIENT_ROLES, POS_ROLES } from 'shared/config/role-routes';

/** Rutas de gestión: sesión + rol + que figuren en el menú asignado al usuario en BD. */
const admin = (roles: string[] = ADMIN_ROLES) => ({
  canActivate: [authGuardGuard, roleGuard, menuAccessGuard],
  data: { roles },
});

export const routes: Routes = [
      {
        path:'auth',
        loadChildren: () => import('./auth/auth.route')
      },
      {
        // Portada. El layout (e-commerce o sidebar) lo decide LayoutShellComponent según el rol.
        path:'',
        component:LayoutShellComponent,
        pathMatch:'full',
        children:[
          { path:'', loadComponent: () => import('@features/landing/landing.component').then(m => m.LandingComponent) }
        ]
      },
      {
        // Punto de venta: EMPLEADO / ADMIN / SUPER_ADMIN, con sidebar.
        path:'pos',
        component:LayoutShellComponent,
        children:[
          { path:'',        ...admin(POS_ROLES), loadComponent: () => import('@features/pos/pos.component') },
          { path:'prices',  ...admin(POS_ROLES), loadComponent: () => import('@features/pos/prices.component') },
          { path:'tickets', ...admin(POS_ROLES), loadComponent: () => import('@features/pos/tickets.component') },
          { path:'cash',    ...admin(POS_ROLES), loadComponent: () => import('@features/pos/cash.component') },
        ]
      },
      {
        // Dashboard del personal (reemplaza "Inicio" para EMPLEADO / ADMIN). Los datos los acota el backend por rol.
        path:'dashboard',
        component:LayoutShellComponent,
        children:[
          { path:'', ...admin(POS_ROLES), loadComponent: () => import('@features/dashboard/dashboard.component') }
        ]
      },
      {
        // Backoffice de pedidos online.
        path:'orders',
        component:LayoutShellComponent,
        children:[
          { path:'', ...admin(POS_ROLES), loadComponent: () => import('@features/orders/orders-admin.component') }
        ]
      },
      {
        path:'products',
        component:LayoutShellComponent,
        children:
        [
          { path: '',  redirectTo: 'products',  pathMatch: 'full'},
          {
            path: 'products',
            loadComponent: () =>
            import('@features/products/products.component').then(m => m.ProductsComponent),
          },
          { path: 'offer', data: { page: 'offer' }, loadComponent: () => import('@features/info/info-page.component') },
          { path: 'benefit', data: { page: 'benefit' }, loadComponent: () => import('@features/info/info-page.component') },
          { path: 'brand', data: { page: 'brand' }, loadComponent: () => import('@features/info/info-page.component') },
          { path: 'Contact', data: { page: 'contact' }, loadComponent: () => import('@features/info/info-page.component') },
          { path: 'ProductActions', component: ProductFormComponent, ...admin() },
          { path: 'supplierActions', component: SupplierListComponent, ...admin() },
          { path: 'presentationactions', component: PresentationsComponent, ...admin() },
          {
            path: 'products/:id',
            loadComponent: () => import('@features/products/details/details.component').then(m => m.DetailsComponent), // detalles standalone
          },
          {
            path:'cart',
            loadComponent: () => import('@features/cart/cart.component').then(m => m.CartComponent)
          },
          {
            // Login obligatorio para pagar; el carrito (localStorage) sobrevive y se vuelve acá tras el login.
            path:'checkout',
            canActivate:[authGuardGuard, roleGuard],
            data:{ roles: CLIENT_ROLES },
            loadComponent: () => import('@features/checkout/checkout.component')
          },
          {
            path:'my-orders',
            canActivate:[authGuardGuard, roleGuard],
            data:{ roles: CLIENT_ROLES },
            loadComponent: () => import('@features/orders/my-orders.component')
          },
          {
            path:'order/:code',
            canActivate:[authGuardGuard],
            loadComponent: () => import('@features/order/order-confirmation.component')
          },
          {
            path:'categoryactions',
            ...admin(),
            loadComponent: () => import('./modules/categories/category-list/category-list.component') // componente standalone
          },
          {
            path: 'lotactions',
            ...admin(),
            loadComponent: () => import('./modules/lots/lot-list/lot-list.component')
          },
          { path: 'suplierActions', redirectTo: 'supplierActions', pathMatch: 'full' },   // alias del nombre viejo (marcadores)
          {
            path:'UserActions',
            ...admin(),
            loadComponent: () => import('./modules/users/users-list/users-list.component')
          },
          {
            path:'assignmenu',
            ...admin(),
            loadComponent: () => import('./modules/menu-assignment/menu-assignment.component').then( m => m.MenuAssignmentComponent)
          }
        ]
      },
      {
        path:'unauthorized',
        loadComponent: () => import('./modules/unauthorized/unauthorized.component').then( u => u.UnauthorizedComponent)
      }
      ,
      { path:'**', redirectTo: '', pathMatch:'full' }
];

export default routes;
