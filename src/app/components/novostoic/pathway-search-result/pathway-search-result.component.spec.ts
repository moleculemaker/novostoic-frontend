import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { JobStatus } from '~/app/api/mmli-backend/v1';
import { NovostoicService } from '~/app/services/novostoic.service';

import { PathwaySearchResultComponent } from './pathway-search-result.component';

describe('PathwaySearchResultComponent', () => {
  let novostoicServiceSpy: jasmine.SpyObj<NovostoicService>;

  beforeEach(async () => {
    novostoicServiceSpy = jasmine.createSpyObj<NovostoicService>(
      'NovostoicService',
      ['getResultStatus', 'getResult'],
      {
        thermoFeasibilityFilterMax: 1000,
        thermoFeasibilityFilterMin: -8000,
      },
    );
    novostoicServiceSpy.getResultStatus.and.returnValue(
      of({
        job_id: 'job-123',
        phase: JobStatus.Completed,
        time_created: 1700000000,
        job_info: '{}',
      } as any),
    );

    await TestBed.configureTestingModule({
      declarations: [PathwaySearchResultComponent],
      providers: [
        { provide: NovostoicService, useValue: novostoicServiceSpy },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => 'job-123' } } },
        },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  function createComponent(): ComponentFixture<PathwaySearchResultComponent> {
    const fixture = TestBed.createComponent(PathwaySearchResultComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('sets noResults$ true and renders "No Pathway Found" for empty pathways array', fakeAsync(() => {
    novostoicServiceSpy.getResult.and.returnValue(of({ pathways: [] }));
    const fixture = createComponent();
    const component = fixture.componentInstance;

    tick(1000);
    fixture.detectChanges();

    expect(component.isLoading$.value).toBeFalse();
    expect(component.noResults$.value).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('No Pathway Found');
    flush();
  }));

  it('sets noResults$ true and renders "No Pathway Found" for null response', fakeAsync(() => {
    novostoicServiceSpy.getResult.and.returnValue(of(null));
    const fixture = createComponent();
    const component = fixture.componentInstance;

    tick(1000);
    fixture.detectChanges();

    expect(component.isLoading$.value).toBeFalse();
    expect(component.noResults$.value).toBeTrue();
    expect(fixture.nativeElement.textContent).toContain('No Pathway Found');
    flush();
  }));

  it('sets noResults$ false when pathways are returned', fakeAsync(() => {
    novostoicServiceSpy.getResult.and.returnValue(
      of({
        primaryPrecursor: { name: 'Substrate' },
        targetMolecule: { name: 'Product' },
        stoichiometry: { reactants: [], products: [] },
        pathways: [
          [
            {
              primaryPrecursor: { name: 'Substrate' },
              targetMolecule: { name: 'Product' },
              reactants: [],
              products: [],
              deltaG: { gibbsEnergy: -10.5, std: 1.2, reaction: 'A => B' },
              enzymes: [],
              reactionId: 'R1',
              reactionRule: 'rule',
              isPrediction: false,
            },
          ],
        ],
      }),
    );
    const fixture = createComponent();
    const component = fixture.componentInstance;

    tick(1000);
    fixture.detectChanges();

    expect(component.isLoading$.value).toBeFalse();
    expect(component.noResults$.value).toBeFalse();
    expect(fixture.nativeElement.textContent).toContain('Selected Stoichiometry');
    flush();
  }));
});
