import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { TableModule } from 'primeng/table';
import { JobStatus } from '~/app/api/mmli-backend/v1';
import { NovostoicService } from '~/app/services/novostoic.service';

import { DgPredictorResultComponent } from './dg-predictor-result.component';

describe('DgPredictorResultComponent', () => {
  let novostoicServiceSpy: jasmine.SpyObj<NovostoicService>;

  beforeEach(async () => {
    novostoicServiceSpy = jasmine.createSpyObj<NovostoicService>('NovostoicService', ['getResultStatus', 'getResult']);
    novostoicServiceSpy.getResultStatus.and.returnValue(
      of({ job_id: 'job-123', phase: JobStatus.Completed, time_created: 1700000000, job_info: '{}' } as any),
    );

    await TestBed.configureTestingModule({
      imports: [TableModule],
      declarations: [DgPredictorResultComponent],
      providers: [
        { provide: NovostoicService, useValue: novostoicServiceSpy },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'job-123' } } } },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  function render(result: any): HTMLElement {
    novostoicServiceSpy.getResult.and.returnValue(of(result));
    const fixture = TestBed.createComponent(DgPredictorResultComponent);
    fixture.detectChanges();
    tick(1000);
    fixture.detectChanges();
    flush();
    return fixture.nativeElement;
  }

  it('says there are no results when the job wrote no output', fakeAsync(() => {
    expect(render(null).textContent).toContain('No results were returned for this job.');
  }));

  it('lists the returned reactions', fakeAsync(() => {
    const text = render([
      { reaction: 'C00001 <=> C00002', molecules: { C00001: { amount: -1 }, C00002: { amount: 1 } }, gibbsEnergy: -5, std: 1 },
    ]).textContent;
    expect(text).toContain('C00001 <=> C00002');
    expect(text).not.toContain('No results were returned');
  }));
});
