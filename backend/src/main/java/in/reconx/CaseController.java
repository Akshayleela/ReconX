package in.reconx;

import java.util.List;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cases")
@ConditionalOnProperty(name="reconx.upload",havingValue="true")
class CaseController {
    private final CaseWorkflow workflow;
    CaseController(CaseWorkflow workflow) { this.workflow=workflow; }

    @GetMapping(params="payment")
    CaseWorkflow.Case read(@RequestParam String payment) { return workflow.read(payment); }

    @GetMapping(params="batch")
    List<?> states(@RequestParam long batch) { return workflow.states(batch); }

    @PostMapping(headers="X-ReconX=local")
    CaseWorkflow.Case apply(@RequestBody CaseWorkflow.Command command) { return workflow.apply(command); }
}
