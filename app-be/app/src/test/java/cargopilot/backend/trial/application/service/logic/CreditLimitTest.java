package cargopilot.backend.trial.application.service.logic;

import static org.assertj.core.api.Assertions.assertThat;

import cargopilot.backend.common.logic.LogicOption;
import cargopilot.backend.common.logic.port.CompanyLogic;
import cargopilot.backend.trial.application.port.out.BillStore;
import cargopilot.backend.trial.domain.model.CreditAction;
import java.lang.reflect.Proxy;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/** Every choice about a limit, below it, on it and above it. That the steps pass the right fields is tested with the bills and the orders. */
class CreditLimitTest {
    private final List<String> asked = new ArrayList<>();

    /** The other bills of the customer come to 100. */
    private final BillStore bills = (BillStore) Proxy.newProxyInstance(getClass().getClassLoader(), new Class<?>[] {BillStore.class}, (proxy, method, args) -> {
        asked.add(method.getName() + List.of(args));
        return new BigDecimal("100");
    });

    /** 300 for a customer, 200 for an order. */
    private final CreditLimit credit = new CreditLimit(new CompanyLogic() {
        @Override
        public <T> T get(LogicOption<T> option) {
            return option.read(option.name().equals("bill.credit-limit") ? "300" : "200").orElseThrow();
        }

        @Override
        public Map<String, String> chosen(String tenant) {
            throw new UnsupportedOperationException();
        }

        @Override
        public List<String> orderOf(String record) {
            throw new UnsupportedOperationException();
        }

        @Override
        public String countryOf(String tenant) {
            throw new UnsupportedOperationException();
        }
    }, bills);

    private String customer(CreditAction choice, String total) {
        var answer = credit.ofCustomer(choice, 7, 42, new BigDecimal(total));
        return answer.verdict() + " " + answer.amount().toPlainString() + "/" + answer.limit().toPlainString();
    }

    private String order(CreditAction choice, String total) {
        var answer = credit.ofOrder(choice, new BigDecimal(total));
        return answer.verdict() + " " + answer.amount().toPlainString() + "/" + answer.limit().toPlainString();
    }

    @Test
    void aCustomerIsJudgedByAllBillsTogether() {
        assertThat(customer(CreditAction.WARN, "200")).isEqualTo("WITHIN 300/300");
        assertThat(customer(CreditAction.WARN, "200.01")).isEqualTo("ASK 300.01/300");
        assertThat(customer(CreditAction.REFUSE, "200")).isEqualTo("WITHIN 300/300");
        assertThat(customer(CreditAction.REFUSE, "200.01")).isEqualTo("REFUSE 300.01/300");
        assertThat(asked).containsOnly("owedBy[7, 42]");
    }

    @Test
    void anOrderIsJudgedByItself() {
        assertThat(order(CreditAction.WARN, "200")).isEqualTo("WITHIN 200/200");
        assertThat(order(CreditAction.WARN, "200.01")).isEqualTo("ASK 200.01/200");
        assertThat(order(CreditAction.REFUSE, "200")).isEqualTo("WITHIN 200/200");
        assertThat(order(CreditAction.REFUSE, "200.01")).isEqualTo("REFUSE 200.01/200");
        assertThat(asked).isEmpty();
    }

    @Test
    void whatIsNotLookedAtAsksNoDatabase() {
        assertThat(credit.ofCustomer(CreditAction.OFF, 7, 0, new BigDecimal("9999")).verdict()).isEqualTo(CreditLimit.Verdict.WITHIN);
        assertThat(credit.ofOrder(CreditAction.OFF, new BigDecimal("9999")).verdict()).isEqualTo(CreditLimit.Verdict.WITHIN);
        assertThat(asked).isEmpty();
    }
}
