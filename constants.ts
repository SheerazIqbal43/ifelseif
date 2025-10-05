
import { CExample } from './types';

export const EXAMPLES: CExample[] = [
  {
    title: "Check Positive, Negative, or Zero",
    code: `
#include <stdio.h>

int main() {
    int number = -5;

    if (number > 0) {
        printf("The number is positive.");
    } else if (number < 0) {
        printf("The number is negative.");
    } else {
        printf("The number is zero.");
    }

    return 0;
}
`
  },
  {
    title: "Age-Based Category Checker",
    code: `
#include <stdio.h>

int main() {
    int age = 25;

    if (age < 13) {
        printf("Child");
    } else if (age >= 13 && age <= 19) {
        printf("Teenager");
    } else {
        printf("Adult");
    }

    return 0;
}
`
  },
  {
    title: "Grade Classification",
    code: `
#include <stdio.h>

int main() {
    int score = 85;

    if (score >= 90) {
        printf("Grade A");
    } else if (score >= 80) {
        printf("Grade B");
    } else if (score >= 70) {
        printf("Grade C");
    } else {
        printf("Grade F");
    }

    return 0;
}
`
  },
  {
    title: "Compare Two Numbers",
    code: `
#include <stdio.h>

int main() {
    int a = 10;
    int b = 20;

    if (a > b) {
        printf("a is greater than b");
    } else if (b > a) {
        printf("b is greater than a");
    } else {
        printf("a and b are equal");
    }

    return 0;
}
`
  },
  {
    title: "Even or Odd",
    code: `
#include <stdio.h>

int main() {
    int num = 7;

    if (num % 2 == 0) {
        printf("The number is even.");
    } else {
        printf("The number is odd.");
    }

    return 0;
}
`
  },
  {
    title: "Temperature-Based Message",
    code: `
#include <stdio.h>

int main() {
    int temp = 15;

    if (temp > 30) {
        printf("It's hot outside.");
    } else if (temp < 10) {
        printf("It's cold outside.");
    } else {
        printf("The weather is moderate.");
    }

    return 0;
}
`
  },
];
