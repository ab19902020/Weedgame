#!/bin/bash
curl -s -m ${T-20} --data-binary "$1" localhost:9440
