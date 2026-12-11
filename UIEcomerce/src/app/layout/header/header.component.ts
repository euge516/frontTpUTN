import { CurrencyPipe, JsonPipe, NgClass, SlicePipe } from '@angular/common';
import { ChangeDetectorRef, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AccountWithMenus } from 'shared/models/Authmenues/accountWithMenus';
import { Menu } from 'shared/models/Authmenues/menu';
import { Tokens } from 'shared/models/token';
import { AuthService } from 'shared/services/auth.service';
import { DecoderTokenService } from 'shared/services/decoder.token.service';
import { MenuService } from 'shared/services/menu.service';
import { TaskService } from 'shared/services/task.service';
import { UserMenuService } from 'shared/services/user.menu.service';
import { MenuAccessService } from 'shared/services/menu-access.service';
import { CartStore } from 'shared/store/shopping-cart.store';
import SpinnerComponent from "../../../shared/components/spinner.component";
import { HasRoleDirective } from 'shared/directives/has-role.directive';
import { POS_ROLES, CLIENT_ROLES } from 'shared/config/role-routes';
import { CategoriesService } from '@api/category.service';
import { toLink } from 'shared/utils/menu-urls';


@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NgClass, CurrencyPipe, SlicePipe, RouterOutlet, JsonPipe, SpinnerComponent, HasRoleDirective],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent implements OnInit {

  showCart = signal<boolean>(false);
  readonly posRoles = POS_ROLES;
  readonly clientRoles = CLIENT_ROLES;
  cartStore = inject(CartStore);
  readonly categories = inject(CategoriesService).categories;
  readonly link = toLink;
  /** El menú "Categoria" se arma con las categorías reales del catálogo, no con URLs fijas. */
  readonly isCategoryMenu = (m: { Url: string }) => m.Url?.trim().toLowerCase() === 'category';

  public menulist: AccountWithMenus[] =[]

  // private readonly menus = inject( MenuService);
  public menus$:Menu[] = [];
  UserName:string ="";

    private readonly cdr = inject(ChangeDetectorRef);

constructor(
      private readonly taskService: TaskService,
      public readonly authService:AuthService,
      private readonly usermemnusvc:UserMenuService,
      private readonly menuAccess:MenuAccessService
    ){
  }
  ngOnInit(): void {
     let token = this.taskService.getJwtToken();
     if( token ){
        const tokensObj:any = DecoderTokenService.decodeToken(token);
        // Menú asignado en BD al usuario logueado (GET /menus/me).
        this.menuAccess.ensureLoaded().subscribe(menus => { this.menus$ = menus as unknown as Menu[]; this.cdr.markForCheck(); }); // el layout padre es OnPush: sin esto el menú no se pinta
        this.UserName = tokensObj.UserName;
     }
     else{
        this.menuAccess.publicMenus().subscribe(menus => { this.menus$ = menus as unknown as Menu[]; this.cdr.markForCheck(); });
     }
  }

  getMenu(AccountId: string){
    this.menus$ = [];
    this.usermemnusvc.getUserWithMenus(AccountId).subscribe( ( menu:any ) =>{
     menu.forEach((element:any) => {
          this.menus$.push(element);
     });
    });
  }

 logout(): void {
      this.taskService.logout();
      location.reload();
      window.location.href ='/products/products'
  }
}
