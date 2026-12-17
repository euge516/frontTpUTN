import { CommonModule } from '@angular/common';  
import { Component, inject, signal } from '@angular/core';  
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';  
import { UsersService } from '@api/user-list.service';  
import { RolesService } from '@api/role.service';  
import { User } from 'shared/models/user-list';  
import { ToastrService } from "ngx-toastr";  
import Swal from 'sweetalert2';  
import { ProvincesService } from '@api/provinces.service'; 
import { Address } from 'shared/models/address';
import { SearchFilterPipe } from 'shared/pipes/search-filter.pipe';
import { PaginatePipe } from 'shared/pipes/paginate.pipe';
import { SortByPipe, SortState } from 'shared/pipes/sort-by.pipe';
import { ColumnFilterPipe, ColumnFilters } from 'shared/pipes/column-filter.pipe';
import { TableExportComponent } from 'shared/components/table-export.component';
import { ExportColumn, ExportService } from 'shared/services/export.service';
import { createColumnVisibility } from 'shared/utils/column-visibility';
import { ColumnPickerComponent } from 'shared/components/column-picker.component';
import { ColumnFilterComponent } from 'shared/components/column-filter.component';
import { SortableDirective } from 'shared/directives/sortable.directive';
import { TablePagerComponent } from 'shared/components/table-pager.component';
import { TableSearchComponent } from 'shared/components/table-search.component';
  
@Component({  
  selector: 'app-users-list',  
  standalone: true,  
  imports: [SearchFilterPipe, PaginatePipe, SortByPipe, SortableDirective, ColumnFilterPipe, ColumnFilterComponent, TableExportComponent, ColumnPickerComponent, TableSearchComponent, TablePagerComponent, ReactiveFormsModule, CommonModule],  
  templateUrl: './users-list.component.html',  
  styleUrl: './users-list.component.scss',  
})  
export default class UsersListComponent {  
  /** Texto del buscador de la tabla. */
  readonly q = signal('');
  readonly page = signal(1);
  readonly sort = signal<SortState | null>(null);
  readonly filters = signal<ColumnFilters>({});
  /** Columnas que se exportan a CSV/PDF. */
  readonly exportColumns: ExportColumn[] = [
    { header: 'Nombre', tableIndex: 1, value: (r: any) => r.FirstName },
    { header: 'Apellido', tableIndex: 2, value: (r: any) => r.LastName },
    { header: 'Email', tableIndex: 3, value: (r: any) => r.Email },
    { header: 'Teléfono', tableIndex: 4, value: (r: any) => r.Phone },
  ];
  /** Columnas visibles (lo oculto tampoco se exporta). */
  readonly cols = createColumnVisibility(() => this.exportColumns, 'usuarios');
  readonly pageSize = signal(10);
  frmFormBasic!: FormGroup; 
  frmAddressForm!: FormGroup;  

  public titlemsg: String = 'Lista de Usuarios';  
  public headeremsg: String = 'En esta pantalla se va a poder ver todos los usuarios disponibles y manipularlos (Modificar, eliminar y agregar)';  
  
  public msgheader: String = 'Agregar Usuario';  
  public msgbody: String = 'Gestione los usuarios del sistema. Puede agregar nuevos usuarios, editar los existentes o eliminarlos si ya no son necesarios.';  
  
  public addressMsgHeader: String = 'Gestión de Direcciones';  
  public addressMsgBody: String = 'Administre las direcciones del usuario seleccionado.';  
  selectedUserId: string = '';  
  isEditMode = false;
  addresses = signal<Address[]>([]); 

  private readonly creationOnlyFields = [
    'Email',
    'Street',
    'StreetNumber',
    'Location',
    'BetweenStreet',
    'Province',
    'Country',
    'UserName',
    'UserPass',
    'ConfUserPass',
  ];

  private readonly usersSvc = inject(UsersService);  
  private readonly rolesSvc = inject(RolesService);  
  private readonly toastrSvc = inject(ToastrService);  
  private readonly provincesSvc = inject(ProvincesService);  
  users = this.usersSvc.users;  
  provinces = this.provincesSvc.provinces;  
  roles = this.rolesSvc.roles;  
  
  constructor(private readonly fb: FormBuilder) {  
    this.createForm();
    this.createAddressForm();  
  }  

  private passwordsMatch: ValidatorFn = (g: AbstractControl): ValidationErrors | null => {
    const passCtrl = g.get('UserPass');
    const confCtrl = g.get('ConfUserPass');
    if (!passCtrl || !confCtrl || passCtrl.disabled || confCtrl.disabled) {
      return null;
    }
    return passCtrl.value === confCtrl.value ? null : { passwordMismatch: true };
  };

  private emailExistsValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = (control.value ?? '').toString().trim().toLowerCase();
      if (!value) return null;
      const currentId = this.frmFormBasic?.get('Id')?.value;
      const exists = this.users().some(
        (u) => u.Id !== currentId && (u.Email ?? '').trim().toLowerCase() === value
      );
      return exists ? { emailExists: true } : null;
    };
  }

  private usernameExistsValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = (control.value ?? '').toString().trim().toLowerCase();
      if (!value) return null;
      const currentId = this.frmFormBasic?.get('Id')?.value;
      const exists = this.users().some(
        (u) =>
          u.Id !== currentId &&
          (u.Accounts ?? []).some((acc) => (acc.UserName ?? '').trim().toLowerCase() === value)
      );
      return exists ? { usernameExists: true } : null;
    };
  }

  private setCreationFieldsEnabled(enabled: boolean): void {
    for (const field of this.creationOnlyFields) {
      const ctrl = this.frmFormBasic.get(field);
      if (!ctrl) continue;
      if (enabled) {
        ctrl.enable({ emitEvent: false });
      } else {
        ctrl.disable({ emitEvent: false });
      }
    }
  }
  
  private createForm(): void {  
    this.frmFormBasic = this.fb.group(
      {
        Id: [''],
        LastName: ['', [Validators.required, Validators.maxLength(100)]],
        FirstName: ['', [Validators.required, Validators.maxLength(100)]],
        Email: [
          '',
          [
            Validators.required,
            Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/),
            Validators.maxLength(50),
            this.emailExistsValidator(),
          ],
        ],
        Phone: ['', [Validators.required, Validators.pattern(/^\+?\d{6,20}$/)]],
        Street: ['', [Validators.required, Validators.maxLength(100)]],
        StreetNumber: ['', [Validators.required, Validators.maxLength(50)]],
        Location: ['', [Validators.required, Validators.maxLength(150)]],
        BetweenStreet: ['', [Validators.required, Validators.maxLength(100)]],
        Province: ['', [Validators.required, Validators.maxLength(150)]],
        Country: ['', [Validators.required, Validators.maxLength(150)]],
        UserName: [
          '',
          [
            Validators.required,
            Validators.pattern(/^[A-Za-z0-9._-]{3,100}$/),
            this.usernameExistsValidator(),
          ],
        ],
        UserPass: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(20)]],
        ConfUserPass: ['', [Validators.required]],
      },
      { validators: this.passwordsMatch }
    );
  }  
  private createAddressForm(): void {  
    this.frmAddressForm = this.fb.group({  
      Id: [''],  
      UserId: [''],  
      Street: ['', [Validators.required]],  
      StreetNumber: ['', [Validators.required]],  
      BetweenStreet: [''],  
      Country: ['', [Validators.required]],  
      Province: ['', [Validators.required]],  
      Location: ['', [Validators.required]]  
    });  
  }  


showModalCreateUser(Id: string = '', option: String) {    
        if (option === 'Editar') {  
        this.isEditMode = true;
        this.msgheader = 'Editar Usuario';  
        this.msgbody = 'Edite nombre, apellido y teléfono del usuario.';  
        this.frmFormBasic.reset();
        this.setCreationFieldsEnabled(false);
          
        this.usersSvc.getUserById(Id).subscribe((resp) => {  
          const primaryAddr: any = resp.Addresses?.[0];
          const primaryAccount = resp.Accounts?.[0];
          this.frmFormBasic.patchValue({  
            Id: resp.Id,  
            FirstName: resp.FirstName,  
            LastName: resp.LastName,  
            Email: resp.Email || '',
            Phone: resp.Phone || resp.PhoneNumber,
            Street: primaryAddr?.Street || '',
            StreetNumber: primaryAddr?.StreetNumber || primaryAddr?.Number || '',
            Location: primaryAddr?.Location || '',
            BetweenStreet: primaryAddr?.BetweenStreet || primaryAddr?.Between || '',
            Province: primaryAddr?.Province || '',
            Country: primaryAddr?.Country || '',
            UserName: primaryAccount?.UserName || '',
        });    
      });    
    }    
        if (option === 'Agregar') {  
          this.isEditMode = false;
          this.msgheader = 'Agregar Usuario';  
          this.msgbody = 'Cree un nuevo usuario para gestionar el acceso al sistema.';  
          this.frmFormBasic.reset();  
          this.setCreationFieldsEnabled(true);
        }    
      
        let dialog = document.getElementById('popup-modal-user');  
        dialog!.classList.remove('hiddenmodal');  
        dialog!.classList.add('showmodal');  
    }  
  
  hideModalUser() {  
    let dialog = document.getElementById('popup-modal-user');  
    dialog!.classList.remove('showmodal');  
    dialog!.classList.add('hiddenmodal');  
    this.frmFormBasic.reset();  
  }  
    
  showAddressModal(userId: string): void {  
      this.selectedUserId = userId;  
      this.loadUserAddresses(userId);  
      this.addressMsgHeader = 'Gestión de Direcciones';  
      this.addressMsgBody = 'Administre las direcciones del usuario seleccionado.';  
      this.resetAddressForm();  
        
      let dialog = document.getElementById('popup-modal-addresses');  
      dialog!.classList.remove('hiddenmodal');  
      dialog!.classList.add('showmodal');  
    }  
    
    hideAddressModal(): void {  
      let dialog = document.getElementById('popup-modal-addresses');  
      dialog!.classList.remove('showmodal');  
      dialog!.classList.add('hiddenmodal');  
      this.resetAddressForm();  
    }  
    
    private loadUserAddresses(userId: string): void {  
      this.usersSvc.getUserById(userId).subscribe({  
        next: (user: User) => {  
          const normalizedAddresses: Address[] = (user.Addresses || []).map((addr: any) => ({
            ...addr,
            StreetNumber: addr.StreetNumber ?? addr.Number ?? '',
            BetweenStreet: addr.BetweenStreet ?? addr.Between ?? '',
          }));
          this.addresses.set(normalizedAddresses);  
        },  
        error: () => {  
          this.toastrSvc.error('Error al cargar direcciones', 'Sistema de Gestión');  
        }  
      });  
    }  
    
    public resetAddressForm(): void {  
      this.frmAddressForm.reset();  
      this.frmAddressForm.patchValue({  
        UserId: this.selectedUserId  
      });  
    }  

  onSubmitBasic() {  
    if (this.frmFormBasic.invalid) {
      this.frmFormBasic.markAllAsTouched();
      this.toastrSvc.warning('Por favor complete correctamente los campos obligatorios', 'Sistema de Gestión');
      return;
    }

    const userId = this.frmFormBasic.value.Id;

    if (this.isEditMode && userId) {
      const basicData = {  
        FirstName: this.frmFormBasic.value.FirstName?.trim(),  
        LastName: this.frmFormBasic.value.LastName?.trim(),  
        Phone: this.frmFormBasic.value.Phone?.trim()  
      };  
        
      this.usersSvc.updateUser(userId, basicData).subscribe({  
        next: () => {  
          this.toastrSvc.success('Datos básicos actualizados con éxito', 'Sistema de Gestión');  
          this.hideModalUser();  
          this.usersSvc.getUsers();  
        },  
        error: (err: any) => {  
          const msg = err?.error?.message || 'Error al actualizar datos básicos';
          this.toastrSvc.error(msg, 'Sistema de Gestión');  
        }  
      });
      return;
    }

    const formValue = this.frmFormBasic.getRawValue();
    const newUser = {
      FirstName: formValue.FirstName.trim(),
      LastName: formValue.LastName.trim(),
      Email: formValue.Email.trim().toLowerCase(),
      Phone: formValue.Phone.trim(),
      auth: {
        UserName: formValue.UserName.trim(),
        UserPass: formValue.UserPass,
      },
      address: {
        Street: formValue.Street.trim(),
        StreetNumber: formValue.StreetNumber.trim(),
        Location: formValue.Location.trim(),
        BetweenStreet: formValue.BetweenStreet.trim(),
        Province: formValue.Province.trim(),
        Country: formValue.Country.trim(),
      },
    };

    this.addUser(newUser as unknown as User);
  }   
  onSubmitAddress(): void {  
    if (this.frmAddressForm.valid) {  
      const addressData = {  
        ...this.frmAddressForm.value,  
        UserId: this.selectedUserId  
      };  
  
      if (addressData.Id) {  
        this.updateAddress(addressData);  
      } else {  
        this.createAddress(addressData);  
      }  
    } else {  
      this.frmAddressForm.markAllAsTouched();  
    }  
  } 
    private createAddress(address: any): void {  
    this.usersSvc.addAddress(address).subscribe({  
      next: () => {  
        this.toastrSvc.success('Dirección agregada con éxito', 'Sistema de Gestión');  
        this.loadUserAddresses(this.selectedUserId);  
        this.resetAddressForm();  
      },  
      error: () => {  
        this.toastrSvc.error('Error al agregar dirección', 'Sistema de Gestión');  
      }  
    });  
  }  
  
  private updateAddress(address: any): void {  
    this.usersSvc.updateAddress(address.Id, address).subscribe({  
      next: () => {  
        this.toastrSvc.success('Dirección actualizada con éxito', 'Sistema de Gestión');  
        this.loadUserAddresses(this.selectedUserId);  
        this.resetAddressForm();  
      },  
      error: () => {  
        this.toastrSvc.error('Error al actualizar dirección', 'Sistema de Gestión');  
      }  
    });  
  }  
  
  editAddress(address: Address): void {  
    const raw: any = address;
    this.frmAddressForm.patchValue({
      ...address,
      StreetNumber: address.StreetNumber ?? raw.Number ?? '',
      BetweenStreet: address.BetweenStreet ?? raw.Between ?? '',
    });  
    this.addressMsgHeader = 'Editar Dirección';  
    this.addressMsgBody = 'Modifique los datos de la dirección seleccionada.';  
  }  
  
  deleteAddress(addressId: string): void {  
    Swal.fire({  
      title: '¿Estás seguro de eliminar esta dirección?',  
      text: 'No podrás revertir esto!',  
      icon: 'warning',  
      showCancelButton: true,  
      confirmButtonText: 'Aceptar',  
      cancelButtonText: 'Cancelar'  
    }).then((result) => {  
      if (result.isConfirmed) {  
        this.usersSvc.deleteAddress(addressId).subscribe({  
          next: () => {  
            this.toastrSvc.success('Dirección eliminada con éxito', 'Sistema de Gestión');  
            this.loadUserAddresses(this.selectedUserId);  
          },  
          error: () => {  
            this.toastrSvc.error('Error al eliminar dirección', 'Sistema de Gestión');  
          }  
        });  
      }  
    });  
  }
  
  addUser(newUser: User) {  
    this.usersSvc.createUser(newUser).subscribe({  
      next: () => {  
        this.toastrSvc.success('El usuario fue creado con éxito', 'Sistema de Gestión y de ventas');  
        this.hideModalUser();  
        this.usersSvc.getUsers();  
        this.frmFormBasic.reset();  
      },  
      error: (err: any) => {  
        const msg = err?.error?.message || 'El usuario no fue creado';
        this.toastrSvc.error(msg, 'Sistema de Gestión y de ventas');  
      },  
    });  
  }  
  
  updateUser(user: User) {  
  if (!user.Id) {  
    this.toastrSvc.error('ID de usuario no válido', 'Sistema de Gestión y de ventas');  
    return;  
  }  
    
  this.usersSvc.updateUser(user.Id, user).subscribe({  
    next: (response: any) => {  
      this.toastrSvc.success('El usuario fue actualizado con éxito', 'Sistema de Gestión y de ventas');  
      this.hideModalUser();  
      this.usersSvc.getUsers();  
      this.frmFormBasic.reset();  
    },  
    error: (err: any) => {  
      this.toastrSvc.error('El usuario no fue actualizado', 'Sistema de Gestión y de ventas');  
      this.frmFormBasic.reset();  
    },  
  });  
}
   showUserActions(userId: string): void {  
    console.log('Mostrar acciones para usuario:', userId);  
    this.toastrSvc.info('Funcionalidad de acciones en desarrollo', 'Sistema de Gestión');  
  }  
 
  showAlert(id: string): void {  
    const swalWithBootstrapButtons = Swal.mixin({  
      customClass: {  
        confirmButton: 'text-white bg-gradient-to-r from-green-400 via-green-500 to-green-600 hover:bg-gradient-to-br focus:ring-4 focus:outline-none focus:ring-green-300 dark:focus:ring-green-800 font-medium rounded-lg text-sm px-5 py-2.5 text-center me-2 mb-2 bg-green-500',  
        cancelButton: 'text-white bg-gradient-to-r from-red-400 via-red-500 to-red-600 hover:bg-gradient-to-br focus:ring-4 focus:outline-none focus:ring-red-300 dark:focus:ring-red-800 font-medium rounded-lg text-sm px-5 py-2.5 text-center me-2 mb-2',  
      },  
      buttonsStyling: true,  
    });  
  
    swalWithBootstrapButtons.fire({  
      title: '¿Estás seguro de eliminar este usuario?',  
      text: 'No podrás revertir esto!',  
      icon: 'warning',  
      showCancelButton: true,  
      confirmButtonText: 'Aceptar',  
      cancelButtonText: 'Cancelar',  
      reverseButtons: true,  
    }).then((result) => {  
      if (result.isConfirmed) {  
        this.usersSvc.deleteUser(id).subscribe({  
          next: (result: any) => {  
            if (result) {  
              swalWithBootstrapButtons.fire({  
                title: 'Eliminar usuario!',  
                text: 'El usuario fue eliminado con éxito!.',  
                icon: 'success',  
              });  
              this.usersSvc.getUsers();  
            } else {  
              swalWithBootstrapButtons.fire({  
                title: 'Cancelar',  
                text: 'El usuario no fue eliminado :)',  
                icon: 'error',  
              });  
            }  
          },  
          error: (err) => {  
            swalWithBootstrapButtons.fire({  
              title: 'Error',  
              text: 'Ocurrió un error durante la eliminación. Por favor intenta de nuevo.',  
              icon: 'error',  
            });  
          },  
        });  
      } else if (result.dismiss === 'cancel') {  
        swalWithBootstrapButtons.fire({  
          title: 'Cancelar',  
          text: 'El usuario no fue eliminado :)',  
          icon: 'error',  
        });  
      }  
    });  
  }  
}