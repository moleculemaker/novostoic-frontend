import { ThermodynamicalFeasibilityRequest } from './dg-predictor';

describe('ThermodynamicalFeasibilityRequest', () => {
  it('coerces string pH and ionicStrength inputs to numbers in toRequestBody()', () => {
    const req = new ThermodynamicalFeasibilityRequest();
    req.form.controls['ph'].setValue('6' as any);
    req.form.controls['ionicStrength'].setValue('0.05' as any);

    const body = req.toRequestBody();
    const jobInfo = JSON.parse(body.job_info);

    expect(jobInfo.ph).toBe(6);
    expect(typeof jobInfo.ph).toBe('number');
    expect(jobInfo.ionic_strength).toBe(0.05);
    expect(typeof jobInfo.ionic_strength).toBe('number');
  });

  it('preserves 0 instead of falling back to defaults', () => {
    const req = new ThermodynamicalFeasibilityRequest();
    req.form.controls['ph'].setValue('0' as any);
    req.form.controls['ionicStrength'].setValue(0);

    const jobInfo = JSON.parse(req.toRequestBody().job_info);
    expect(jobInfo.ph).toBe(0);
    expect(jobInfo.ionic_strength).toBe(0);
  });

  it('recognizes the example even when numeric controls hold stringified values', () => {
    const req = new ThermodynamicalFeasibilityRequest().exampleRequest();
    req.form.controls['ph'].setValue('7' as any);
    req.form.controls['ionicStrength'].setValue('0.1' as any);

    expect(req.isExampleUsed()).toBeTrue();
  });
});
