import { PathwaySearchRequest } from './pathway-search';

describe('PathwaySearchRequest', () => {
  const fakeService = {} as any;

  it('enforces whole-number bounds on maxSteps, maxPathways, and numEnzymeCandidates', () => {
    const req = new PathwaySearchRequest(fakeService);
    req.form.controls['maxSteps'].setValue(0);
    expect(req.form.controls['maxSteps'].invalid).toBeTrue();
    req.form.controls['maxSteps'].setValue(2.5 as any);
    expect(req.form.controls['maxSteps'].invalid).toBeTrue();
    req.form.controls['maxSteps'].setValue(11);
    expect(req.form.controls['maxSteps'].invalid).toBeTrue();
    req.form.controls['maxSteps'].setValue(1);
    expect(req.form.controls['maxSteps'].valid).toBeTrue();

    req.form.controls['maxPathways'].setValue(0);
    expect(req.form.controls['maxPathways'].invalid).toBeTrue();
    req.form.controls['maxPathways'].setValue(1.5 as any);
    expect(req.form.controls['maxPathways'].invalid).toBeTrue();
    req.form.controls['maxPathways'].setValue(10);
    expect(req.form.controls['maxPathways'].valid).toBeTrue();

    req.form.controls['numEnzymeCandidates'].setValue(0);
    expect(req.form.controls['numEnzymeCandidates'].valid).toBeTrue();
    req.form.controls['numEnzymeCandidates'].setValue(0.5 as any);
    expect(req.form.controls['numEnzymeCandidates'].invalid).toBeTrue();
    req.form.controls['numEnzymeCandidates'].setValue(11);
    expect(req.form.controls['numEnzymeCandidates'].invalid).toBeTrue();
  });

  it('resets useEnzymeSelection back to initial default (true)', () => {
    const req = new PathwaySearchRequest(fakeService);
    req.form.controls['useEnzymeSelection'].setValue(false);
    req.resetSetting();
    expect(req.form.controls['useEnzymeSelection'].value).toBeTrue();
  });

  it('handles isExampleUsed safely when coReactants or coProducts have fewer entries', () => {
    const req = new PathwaySearchRequest(fakeService);
    expect(() => req.isExampleUsed()).not.toThrow();
    expect(req.isExampleUsed()).toBeFalse();

    const ex = PathwaySearchRequest.useExample(fakeService);
    expect(ex.isExampleUsed()).toBeTrue();

    // Resetting the settings restores the example's own values, so it still matches.
    ex.resetSetting();
    expect(ex.isExampleUsed()).toBeTrue();
  });

  it('preserves matching amounts when sparse coReactants/coProducts are loaded', () => {
    const req = new PathwaySearchRequest(fakeService);
    req.addCoReactant();
    req.addCoProduct();

    req.primaryPrecursor = { status: 'loaded', data: { metanetx_id: 'MNXM1' } as any };
    req.targetMolecule = { status: 'loaded', data: { metanetx_id: 'MNXM2' } as any };
    req.form.controls['primaryPrecursor'].setValue({ molecule: 'MNXM1', amount: 1 });
    req.form.controls['targetMolecule'].setValue({ molecule: 'MNXM2', amount: 1 });

    // First co-reactant/co-product empty (status 'na'), second loaded with amount 2 and 3
    req.coReactants = [
      { status: 'na', data: null },
      { status: 'loaded', data: { metanetx_id: 'MNXM10' } as any },
    ];
    req.form.controls['coReactants'].at(0).setValue({ molecule: '', amount: 99 });
    req.form.controls['coReactants'].at(1).setValue({ molecule: 'MNXM10', amount: 2 });

    req.coProducts = [
      { status: 'na', data: null },
      { status: 'loaded', data: { metanetx_id: 'MNXM13' } as any },
    ];
    req.form.controls['coProducts'].at(0).setValue({ molecule: '', amount: 88 });
    req.form.controls['coProducts'].at(1).setValue({ molecule: 'MNXM13', amount: 3 });

    const jobInfo = JSON.parse(req.toRequestBody().job_info);
    expect(jobInfo.reactants).toEqual([{ amount: 2, molecule: 'MNXM10' }]);
    expect(jobInfo.products).toEqual([{ amount: 3, molecule: 'MNXM13' }]);
  });
});
