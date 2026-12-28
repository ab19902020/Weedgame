#!/bin/bash
# mkhead.sh PERSON [options json]
cd "$(dirname "$0")"; sed -e "s/^RUN: const id = ID/RUN: const id = '$1'/" -e "s/OPT/${2:-{\}}/" mkhead.js > /tmp/claude-0/mkh.js; T=115 ./mk.sh 9370 @/tmp/claude-0/mkh.js; ./mk.sh 9370 LOG | head -20
