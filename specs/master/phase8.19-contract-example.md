# Phase 8.19 Contract Example — Frontend-only Batch Validation

## Example task block

```yaml
id: T23
status: pending
wave: 2
depends_on: []
acceptance_refs:
  - AC-T23-copy
plan_refs:
  - "§4 UI rendering updates"
affected_files:
  - emp-upms/emp-upms-server/src/main/webapp/WEB-INF/views/demo.jsp
change_surface: frontend_only
implementation_wave: ui-copy-wave-2
validation_batch: ui-render-wave-2
validation_timing: batch_end
requires_verify_before_next: false
validation:
  - browser/manual check affected JSP page renders expected copy and image => AC-T23-copy
required_artifacts:
  - artifacts/ui-render-wave-2.md
verification_availability:
  - manual_browser_evidence
risk: []
```

## Example verify.md batch section

```yaml
verification_batches:
  - id: ui-render-wave-2
    timing: batch_end
    tasks:
      - T21
      - T22
      - T23
    change_surface: frontend_only
    setup:
      - start application/browser environment once if required
    checks:
      - open affected JSP pages
      - verify expected copy/image/style changes
      - collect DOM/text/screenshot evidence where available
    forbidden_validation:
      - maven_compile
      - gradle_build
    required_artifacts:
      - artifacts/ui-render-wave-2.md
    acceptance_mapping:
      T21:
        - AC-T21-copy
      T22:
        - AC-T22-image
      T23:
        - AC-T23-copy
    failure_policy:
      repair_flow: deferred
      rerun_scope: pending_design
```

## Meaning

- T23 can be implemented and left pending validation while T21/T22/T23 accumulate.
- Backend Maven/Gradle build is forbidden because the change surface is frontend-only.
- Batch validation can reuse one environment/session and produce shared evidence.
- Evidence is still mapped back to individual task acceptance refs.
- Failure repair is not part of Phase 8.19.
