/**
 * Preset Turing Machine examples for educational demonstration.
 * Each preset includes rules, input, description, and display name.
 */

const PRESETS = {

  binaryIncrement: {
    name: "Binary Increment",
    description: "Adds 1 to a binary number. The head starts at the leftmost bit, moves right to find the end, then propagates the carry leftward.",
    input: "1011",
    rules: `#start: q0
#accept: q_done

# Move right to end of number
q0, 0 -> q0, 0, R
q0, 1 -> q0, 1, R
q0, _ -> q_back, _, L

# Move left, incrementing
q_back, 0 -> q_done, 1, L
q_back, 1 -> q_back, 0, L
q_back, _ -> q_done, 1, S`
  },

  palindromeChecker: {
    name: "Palindrome Checker",
    description: "Checks if a binary string is a palindrome. Marks characters from both ends, comparing them until the string is consumed or a mismatch is found.",
    input: "10101",
    rules: `#start: q0
#accept: q_accept
#reject: q_reject

# Check first character
q0, 0 -> q_find0, X, R
q0, 1 -> q_find1, X, R
q0, X -> q_accept, X, S
q0, _ -> q_accept, _, S

# Find matching 0 at right end
q_find0, 0 -> q_find0, 0, R
q_find0, 1 -> q_find0, 1, R
q_find0, X -> q_check0, X, L
q_find0, _ -> q_check0, _, L

q_check0, 0 -> q_return, X, L
q_check0, 1 -> q_reject, 1, S
q_check0, X -> q_accept, X, S

# Find matching 1 at right end
q_find1, 0 -> q_find1, 0, R
q_find1, 1 -> q_find1, 1, R
q_find1, X -> q_check1, X, L
q_find1, _ -> q_check1, _, L

q_check1, 1 -> q_return, X, L
q_check1, 0 -> q_reject, 0, S
q_check1, X -> q_accept, X, S

# Return to left end
q_return, 0 -> q_return, 0, L
q_return, 1 -> q_return, 1, L
q_return, X -> q0, X, R`
  },

  unaryAddition: {
    name: "Unary Addition",
    description: "Adds two unary numbers separated by '+'. For example, 111+11 (3+2) produces 11111 (5). Replaces the '+' with '1' and erases the last '1'.",
    input: "111+11",
    rules: `#start: q0
#accept: q_done

# Move right to find '+'
q0, 1 -> q0, 1, R
q0, + -> q1, 1, R

# Move right to end
q1, 1 -> q1, 1, R
q1, _ -> q2, _, L

# Erase last 1
q2, 1 -> q_done, _, L`
  },

  binaryToUnary: {
    name: "Binary to Unary",
    description: "Converts a simple binary number to unary representation. Demonstrates repeated subtraction and tally marking. Works for small binary numbers (up to ~4 bits).",
    input: "101",
    rules: `#start: q0
#accept: q_done

# Move to rightmost bit
q0, 0 -> q0, 0, R
q0, 1 -> q0, 1, R
q0, # -> q0, #, R
q0, | -> q0, |, R
q0, _ -> q_sub, _, L

# Subtract 1 from binary (from right)
q_sub, 0 -> q_sub, 1, L
q_sub, 1 -> q_borrow, 0, L
q_sub, # -> q_clean, #, R
q_sub, | -> q_sub, |, L

# Continue borrow
q_borrow, 0 -> q_borrow, 0, L
q_borrow, 1 -> q_borrow, 1, L
q_borrow, # -> q_borrow, #, L
q_borrow, | -> q_borrow, |, L
q_borrow, _ -> q_addtally, _, R

# Add a tally mark at left
q_addtally, 0 -> q_addtally, 0, R
q_addtally, 1 -> q_addtally, 1, R
q_addtally, # -> q_writetally, #, R
q_addtally, | -> q_addtally, |, R
q_addtally, _ -> q_writetally, _, L

q_writetally, _ -> q0, |, R

# Clean up leading zeros -> done check
q_clean, 0 -> q_clean, _, R
q_clean, 1 -> q_notdone, 1, L
q_clean, _ -> q_done, _, S
q_clean, | -> q_done, |, S

q_notdone, _ -> q0, 1, R
q_notdone, 0 -> q_notdone, 0, L
q_notdone, 1 -> q_notdone, 1, L`
  },

  busyBeaver3: {
    name: "3-State Busy Beaver",
    description: "The classic 3-state Busy Beaver Turing machine. It writes the maximum number of 1s (six) on the tape before halting. A famous example in computability theory.",
    input: "",
    rules: `#start: A
#accept: HALT

A, _ -> B, 1, R
A, 1 -> C, 1, L
B, _ -> A, 1, L
B, 1 -> B, 1, R
C, _ -> B, 1, L
C, 1 -> HALT, 1, S`
  },

  zeroReplacer: {
    name: "Replace 0s with 1s",
    description: "A simple machine that scans right and replaces every 0 with 1, leaving existing 1s unchanged. Good introductory example.",
    input: "010010",
    rules: `#start: q0
#accept: q_done

q0, 0 -> q0, 1, R
q0, 1 -> q0, 1, R
q0, _ -> q_done, _, L`
  },

  even1Checker: {
    name: "Even Number of 1s",
    description: "Checks if the input binary string contains an even number of 1s. Uses two states to track parity. Accepts if even, rejects if odd.",
    input: "110110",
    rules: `#start: q_even
#accept: q_even
#reject: q_odd

# In even state
q_even, 0 -> q_even, 0, R
q_even, 1 -> q_odd, 1, R

# In odd state
q_odd, 0 -> q_odd, 0, R
q_odd, 1 -> q_even, 1, R`
  },

  duplicator: {
    name: "String Duplicator",
    description: "Duplicates a binary string after a # separator. Input '10' becomes '10#10'. Demonstrates marking and copying techniques.",
    input: "10",
    rules: `#start: q0
#accept: q_done

# Mark and find separator
q0, 0 -> q_copy0, X, R
q0, 1 -> q_copy1, Y, R
q0, # -> q_clean, #, R
q0, _ -> q_sep, _, L

# Add separator first time
q_sep, X -> q_sep, X, L
q_sep, Y -> q_sep, Y, L
q_sep, 0 -> q_sep, 0, L
q_sep, 1 -> q_sep, 1, L
q_sep, _ -> q_addsep, _, R

q_addsep, X -> q_addsep, X, R
q_addsep, Y -> q_addsep, Y, R
q_addsep, 0 -> q_addsep, 0, R
q_addsep, 1 -> q_addsep, 1, R
q_addsep, _ -> q_goback, #, L

q_goback, X -> q_goback, X, L
q_goback, Y -> q_goback, Y, L
q_goback, 0 -> q_goback, 0, L
q_goback, 1 -> q_goback, 1, L
q_goback, _ -> q0, _, R

# Copy 0 to right of separator
q_copy0, 0 -> q_copy0, 0, R
q_copy0, 1 -> q_copy0, 1, R
q_copy0, X -> q_copy0, X, R
q_copy0, Y -> q_copy0, Y, R
q_copy0, # -> q_paste0, #, R

q_paste0, 0 -> q_paste0, 0, R
q_paste0, 1 -> q_paste0, 1, R
q_paste0, _ -> q_ret, 0, L

# Copy 1 to right of separator
q_copy1, 0 -> q_copy1, 0, R
q_copy1, 1 -> q_copy1, 1, R
q_copy1, X -> q_copy1, X, R
q_copy1, Y -> q_copy1, Y, R
q_copy1, # -> q_paste1, #, R

q_paste1, 0 -> q_paste1, 0, R
q_paste1, 1 -> q_paste1, 1, R
q_paste1, _ -> q_ret, 1, L

# Return to leftmost unmarked
q_ret, 0 -> q_ret, 0, L
q_ret, 1 -> q_ret, 1, L
q_ret, # -> q_ret, #, L
q_ret, X -> q_ret, X, L
q_ret, Y -> q_ret, Y, L
q_ret, _ -> q0, _, R

# Clean up X -> 0, Y -> 1
q_clean, X -> q_clean, 0, R
q_clean, Y -> q_clean, 1, R
q_clean, 0 -> q_clean, 0, R
q_clean, 1 -> q_clean, 1, R
q_clean, _ -> q_done, _, L`
  }
};

window.PRESETS = PRESETS;
