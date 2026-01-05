import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as cdk from 'aws-cdk-lib/core';
import * as rds from 'aws-cdk-lib/aws-rds'

import * as ecspatterns from 'aws-cdk-lib/aws-ecs-patterns';
import { Construct } from 'constructs';
import path from 'path';
import { DockerImageAsset } from 'aws-cdk-lib/aws-ecr-assets';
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

    // Build a Docker image from the local app/Dockerfile and publish to ECR
    const imageAsset = new DockerImageAsset(this, 'WintercupAppImage', {
      directory: path.resolve(__dirname, '..', '..', 'app'), // folder containing Dockerfile
      file: 'Dockerfile',
    });

    new ecspatterns.ApplicationLoadBalancedFargateService(this, 'WintercupService', {
      cluster,
      publicLoadBalancer: true,
      cpu: 256,
      memoryLimitMiB: 512,
      desiredCount: 1,
      taskImageOptions: {
        image: ecs.ContainerImage.fromDockerImageAsset(imageAsset),
        containerPort: 3000,
      },
    });

    const rdsCluster = new rds.DatabaseCluster(this, 'WintercupRDS', {
      engine: rds.DatabaseClusterEngine.auroraMysql({
        version: rds.AuroraMysqlEngineVersion.VER_3_11_0,
      }),
      vpc: vpc,
      vpcSubnets: {
        subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
      },
      instances: 1,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      defaultDatabaseName: 'wintercupdb',

    });
    
    rdsCluster.connections.allowDefaultPortInternally();

  }
}
