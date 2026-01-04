import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as cdk from 'aws-cdk-lib/core';
import { Construct } from 'constructs';
// import * as sqs from 'aws-cdk-lib/aws-sqs';

export class ECSStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const vpc = new ec2.Vpc(this, 'MyVpc', {
      maxAzs: 1,
      ipAddresses: ec2.IpAddresses.cidr('172.16.0.0/24'),
      natGateways: 1,
      subnetConfiguration: [
        {
          cidrMask: 26,
          name: 'public-subnet',
          subnetType: ec2.SubnetType.PUBLIC,
        },
        {
          cidrMask: 26,
          name: 'private-subnet',
          subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
        },
      ],

    });

    const cluster = new ecs.Cluster(this, 'WintercupCluster', {
      vpc,
      clusterName: 'wintercup-cluster',

    });

  }
}
