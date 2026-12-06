package tn.arene.ms4evaluation;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;
@EnableFeignClients
@SpringBootApplication
public class Ms4EvaluationApplication {

    public static void main(String[] args) {
        SpringApplication.run(Ms4EvaluationApplication.class, args);
    }

}
